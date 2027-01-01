// ビートクエストの遊び方の案内。どの画面でも、枠・矢印・吹き出し・「次へ ▶」・「案内をやめる」はここの1つの部品だけを使う(r1226-287・291)
//
// 【使い方】
//   段を足す … BEAT_QUEST_TUTORIAL_STEPS に1行(id・t 文・sel 指す物・when 出す時)。押す案内は tap、そこだけ押せる時は lock、読む案内は read。文の数字や技の名前は決め打ちせず、x(今の画面の値)から出す
//   見た目   … BeatQuestGuideSign。押す = 光る金ぶち+矢印+一言 / 読む = 細い線+「次へ ▶」 / 演奏の頭の説明 = 真ん中の札+「次へ ▶」。「案内をやめる」は、どの形でも出る
//   置き場所 … beatQuestGuidePlace。顔・名前・ライフ・窓の文(BEAT_QUEST_GUIDE_KEEP)を避けて、指す物に近い所を選ぶ。段ごとに位置を決めない。避ける物を足す時は BEAT_QUEST_GUIDE_KEEP に1行
// 【してはいけない事】 まわりを暗くする / 案内だけの別の札やボタンを作る / 画面の側で吹き出しの位置を直す
//
// ── 遊び方の案内(r1213-001 追記13 社長「いきなりすぎるから1話めの流れからチュートリアルいれたほうがいい」) ──
// 物語の流れの中で、短い台詞の吹き出しと、指す物を光らせる枠で教える。押すのは本物のボタン(案内用のボタンは作らない)。演奏は止めない。
// 場面の表: docs/progress/beat-quest-tutorial-2026-12-13/README.md。目印は戦いの画面の担当と合わせた名前(12/13)。
// 見た案内は新しいキー mh_beat_quest_open_tutorial_v2 = { v: 1, seen: [id…] } に足す(ほかのキーは触らない・壊れた値は空として読む)
const BEAT_QUEST_TUTORIAL_KEY = 'mh_beat_quest_open_tutorial_v2'; // 体験版の再開で全員1から(12/17・_v1 は消さず読まないだけ。BEAT_QUEST_FRESH_NOTE)
const beatQuestTutorialNormalize = (raw) => {
  const seen = raw && typeof raw === 'object' && Array.isArray(raw.seen) ? raw.seen.filter((x) => typeof x === 'string' && /^[a-z0-9-]{1,24}$/.test(x)) : [];
  return { v: 1, seen: [...new Set(seen)].slice(0, 300) }; // 上限は、段の数よりずっと多く(超えた分は捨てられ、その案内が開くたびに出てしまう)
};
let beatQuestTutorialCache = null; // 読めたら { v, seen }。読む前・読めないときは null(読めない間は案内を出さない)
let beatQuestTutorialSaved = new Set(); // 端末へ書いた(書こうとした)物。画面が先に見た印を付けても、ここに無ければ書く
const beatQuestGuideOwner = () => typeof beatQuestSlotToken === 'function' ? beatQuestSlotToken() : null;
const beatQuestGuideHere = (owner) => !owner || beatQuestSlotCanAct(owner);
const beatQuestTutorialLoad = async () => {
  const owner = beatQuestGuideOwner();
  if (beatQuestTutorialCache) return beatQuestTutorialCache;
  try { const v = beatQuestTutorialNormalize(await storeGet(BEAT_QUEST_TUTORIAL_KEY, null)); if (!beatQuestGuideHere(owner)) return null; if (!beatQuestTutorialCache) { beatQuestTutorialCache = v; beatQuestTutorialSaved = new Set(v.seen); } } catch (_) { return null; }
  return beatQuestTutorialCache;
};
// 覚えは入れ替えずに足す(2つを続けて付けても、片方が消えない)
const beatQuestTutorialMark = async (id) => {
  const owner = beatQuestGuideOwner(); if (!beatQuestGuideHere(owner) || !(await beatQuestTutorialLoad()) || !beatQuestGuideHere(owner)) return; const cur = beatQuestTutorialCache; if (!cur || (cur.seen.includes(id) && beatQuestTutorialSaved.has(id))) return;
  if (!cur.seen.includes(id)) cur.seen.push(id); beatQuestTutorialSaved.add(id);
  try { await storeSet(BEAT_QUEST_TUTORIAL_KEY, beatQuestTutorialNormalize(cur), false); } catch (_) { /* 書けなくても遊びは止めない(この起動の間は出さない) */ }
};
// 案内をやめたか(r1226-247)。{ v: 1, stop }。やめても物語と記録はそのまま。「遊び方」の窓からまた見られる(beatQuestGuideRestart)。見た印(mh_beat_quest_open_tutorial_v2)とは別のキー
const BEAT_QUEST_GUIDE_KEY = 'mh_beat_quest_open_guide_v1';
let beatQuestGuideCache = null; // 読めない間は null(案内を出さない・縛らない)
const beatQuestGuideLoad = async () => {
  const owner = beatQuestGuideOwner(); if (beatQuestGuideCache) return beatQuestGuideCache;
  try { const v = await storeGet(BEAT_QUEST_GUIDE_KEY, null); if (!beatQuestGuideHere(owner)) return null; if (!beatQuestGuideCache) beatQuestGuideCache = { v: 1, stop: !!(v && typeof v === 'object' && v.stop === true) }; /* 2か所から同時に読んでも、控えは1つ(入れ替わると、出ている吹き出しが残る) */ } catch (_) { return null; }
  return beatQuestGuideCache;
};
const beatQuestGuideStop = async (stop = true) => { beatQuestGuideCache = { v: 1, stop }; try { await storeSet(BEAT_QUEST_GUIDE_KEY, beatQuestGuideCache, false); } catch (_) { /* 書けなくても、この起動の間はやめたまま */ } };
// また見る: やめた印を戻し、見た印も空にする。縛る段は、第3話まで初めて進めている人にだけ出る
const beatQuestGuideRestart = async () => {
  // 物語の区間を読んだ印は遊び方の案内ではない。ガイドを初めてから見る時も残す。
  const owner = beatQuestGuideOwner(), tutorial = await beatQuestTutorialLoad(); if (!tutorial || !beatQuestGuideHere(owner)) return;
  const storySeen = tutorial.seen.filter(id => ['opening-parcel','opening-young','opening-trip-done'].includes(id));
  await beatQuestGuideStop(false); if (!beatQuestGuideHere(owner)) return; beatQuestTutorialCache = beatQuestTutorialNormalize({ seen: storySeen }); beatQuestTutorialSaved = new Set(storySeen);
  try { await storeSet(BEAT_QUEST_TUTORIAL_KEY, beatQuestTutorialCache, false); } catch (_) { /* この起動の間は出る */ }
  window.dispatchEvent(new Event('mh-beat-quest-guide'));
};
// c … { b(戦い), last, ep(物語の話・戦い中), story(進み具合), live(演奏の状態), noGear, guide(第1〜3話を初めて進めている人), step(何戦目か・0から), boss }
// 起きたら止めて教える物(r1226-344): 技の場面(BeatQuestScene)が終わる所で止め、出ている字を指して説明する。読み終えたら場面が進む
//   id … いま止めている物(段の表の hold と同じ名前)。forced … 教えるために必ず出した物(「今回は必ず出ます」と書く)
const BEAT_QUEST_GUIDE_HOLD = { id: '', forced: false };
const beatQuestGuideHoldSteps = (id) => BEAT_QUEST_TUTORIAL_STEPS.filter((x) => x.hold === id);
const beatQuestGuideHoldLeft = (id) => !!beatQuestGuideCache && !beatQuestGuideCache.stop && !!beatQuestTutorialCache && beatQuestGuideHoldSteps(id).some((x) => !beatQuestTutorialCache.seen.includes(x.id));
// この技の後に止めて教える物。1回に1つだけで、クリティカルが先。無ければ ''
const beatQuestGuideHoldOf = (b, log) => {
  const run = b && b.run, no = run ? Number(run.story) || 0 : 0; if (!log || log.k !== 'ally' || !(log.v > 0) || no < 1 || no > 3 || run.firstClear !== true || run.lap) return '';
  const id = log.crit ? (log.superCrit ? 'super' : 'crit') : ''; if (id && beatQuestGuideHoldLeft(id)) return id;
  return no === 1 && beatQuestGuideHoldLeft('judge') ? 'judge' : '';
};
// 場面の側で使う。返す値 … 場面を終える前に呼ぶ関数。止めた時は true を返し、読み終えたら(案内が出せない・やめた時も)go を呼ぶ
const useBeatQuestGuideHold = (b, log, plain = false) => { // plain … 技の演出「なし」の札(成績の字が無いので、クリティカルだけ止める)
  const st = React.useRef(null); if (!st.current) { const id = beatQuestGuideHoldOf(b, log); st.current = { id: plain && id === 'judge' ? '' : id, on: false, timer: 0 }; }
  React.useEffect(() => () => { clearInterval(st.current.timer); if (st.current.on) BEAT_QUEST_GUIDE_HOLD.id = ''; }, []);
  return {
    due: () => !!st.current.id, on: () => st.current.on,
    stop: (go) => {
      const x = st.current; if (!x.id || x.on) return x.on;
      x.on = true; BEAT_QUEST_GUIDE_HOLD.id = x.id; BEAT_QUEST_GUIDE_HOLD.forced = beatQuestLessonCrit({ ...b, log: b.log.slice(0, -1) }, 0) > 0; let miss = 0, met = false; // met … 案内が一度は出たか
      x.timer = setInterval(() => {
        const here = !!document.querySelector('[data-beat-quest-coach],[data-beat-quest-guide="ask"]'); if (here) met = true; miss = here ? 0 : miss + 1;
        if (beatQuestGuideHoldLeft(x.id) && miss < (met ? 25 : 100)) return; // 一度出た後に 2.5秒 出ない時は進む(行き止まりにしない)。まだ出ていない間は、遅い端末のために 10秒 まで待つ
        clearInterval(x.timer); x.id = ''; x.on = false; BEAT_QUEST_GUIDE_HOLD.id = ''; go();
      }, 100);
      return true;
    },
  };
};
// 案内は2種類だけ(r1226-256)。どちらも、まわりは暗くしない(r1226-235)
//   tap … 押してもらう案内。光る金ぶち+矢印+「◯◯を押す」。true なら sel その物、文字なら矢印の先。lock … そこだけ押せる(guide の人だけ)
//   read … 読むだけの案内。指す物は細い線。吹き出しの「次へ ▶」か、画面のどこかを押すと進む
//   押した・読んだ時にだけ「見た」になる(閉じる・回す・戻る、では消えない)。also … 一緒に見た事にする / later … 押しても、まだ見た事にしない
const beatQuestCoachTurn = (c) => c.b && !c.b.over && !(c.live && c.live.playing);
const beatQuestCoachAlly = (c) => { if (!beatQuestCoachTurn(c)) return false; const n = beatQuestTurnNow(c.b); return !!n && n.who === 'ally'; }; // 味方の番だけ
// 1つの番に教えるのは1つだけ(表 SHIKUMI-HYOU.md)。段の表で one を付けた物は、同じ番に2つ続けて出さない。番のしるし … 話・何戦目か・そこまでに起きた事の数
const beatQuestCoachTurnKey = (c) => (c.b && c.b.run ? `${c.ep}|${c.b.run.step}|${c.b.log.length}` : '');
const beatQuestCoachHits = (c) => (c.b ? c.b.log.filter((l) => l.k === 'ally').length : 0); // この戦いで、味方が技を出した回数
const beatQuestCoachExPicked = () => document.querySelectorAll('[data-beat-quest-ex-pick][aria-pressed="true"]').length; // いま選んでいる EX の数
// 「○○のターン」の札が出ている間か。案内は、札が消えてから出す(数字や顔に重なったまま止まらない)。押す所を縛る案内だけは待たず、札を消して出す
const beatQuestCoachCue = () => { const e = document.querySelector('[data-beat-quest-turn-cue]'); if (!e || e.style.visibility === 'hidden') return null; const s = getComputedStyle(e); return e.offsetWidth && Number(s.opacity) > 0.03 ? e : null; };
const beatQuestCoachWide = () => !!document.querySelector('.bqp-wide'); // 横の並び(味方の札に、印の行が無い)
const beatQuestCoachSelected = (q, c) => c.ep >= 6 || !!document.querySelector(`[data-beat-quest-techs] .bqv-tech${q}[aria-pressed="true"]`);
const beatQuestCoachEp1Ex = (c) => c.guide && c.ep === 1 && c.boss && beatQuestCoachTurn(c) && c.seen.includes('b3-go');
// もらう武器の種類の名前(その話の山場の前の物。渡す物が替わっても、文はそのまま合う)
const beatQuestGuideGiftKind = (no = 1) => { try { return beatQuestArmKindName({ form: beatQuestArmGiftsOf(no, 'before')[0][0] }); } catch (_) { return '武器'; } };
// いま番の子が、いちばん新しく「ガッツをためる」をした子か。ためた子の番が回って来た時に、その子のガッツを指す(次の番の別の子を指さない)
const beatQuestCoachRested = (b) => { const L = b.log.filter((l) => l.k === 'rest'), now = beatQuestTurnNow(b); return !!L.length && !!now && now.who === 'ally' && now.i === L[L.length - 1].i; };
const BEAT_QUEST_TUTORIAL_STEPS = Object.freeze([
  // 味方の番: 技を選ぶ → 予測ダメージ → 攻撃する
  { id: 'b1-pick', t: (x) => `まずは|「${x.name || '技'}」を|押す`, tap: true, lock: true, later: true, sel: '[data-beat-quest-techs]:not(:has([aria-pressed="true"])) .bqv-tech:not(.rest):enabled', when: (c) => c.guide && c.ep === 1 && beatQuestCoachTurn(c) },
  { id: 'b1-dmg', t: (x) => `上手に叩くほど、|大きくなります。${x.foe ? `||敵のライフ ${x.foe} |以上で|倒せます` : ''}`, read: true, sel: '.bqp-pred:not(.heal)', when: (c) => c.guide && c.ep === 1 && beatQuestCoachTurn(c) },
  { id: 'b1-go', t: (x) => `「${x.go || '攻撃する'}」を|押す`, tap: true, lock: true, also: 'b1-pick', sel: '[data-beat-quest-techs] ~ .bqv-options [data-beat-quest-go]:enabled', when: (c) => c.guide && c.ep === 1 && beatQuestCoachTurn(c) },
  // 敵の番: 何もしない(1つの数字) → 防御(幅) → 防御する
  { id: 'b2-idle', t: '「何もしない」を|押す', tap: true, lock: true, sel: '[data-beat-quest-guard-acts] [data-beat-quest-idle-pick][aria-pressed="false"]', when: (c) => c.guide && c.ep === 1 && beatQuestCoachTurn(c) },
  { id: 'b2-num', t: '何もしないと、|この数字を|そのまま受けます', read: true, near: 2, sel: '.bqv-camp:has([data-beat-quest-idle-pick][aria-pressed="true"]) [data-beat-quest-hurt]', when: (c) => c.guide && c.ep === 1 && beatQuestCoachTurn(c) && c.seen.includes('b2-idle') },
  { id: 'b2-guard', t: '「防御」を|押す', tap: true, lock: true, sel: '[data-beat-quest-guard-pick][aria-pressed="false"]', when: (c) => c.guide && c.ep === 1 && beatQuestCoachTurn(c) && c.seen.includes('b2-idle') },
  { id: 'b2-go', t: '「防御する」を|押す', tap: true, lock: true, sel: '[data-beat-quest-guard]', when: (c) => c.guide && c.ep === 1 && beatQuestCoachTurn(c) && c.seen.includes('b2-idle') },
  // 起きたら止めて教える物(hold)。倍率と割合は、計算の表の値から出す
  { id: 'judge', hold: 'judge', t: '線にぴったりで|MARVELOUS。||多いほど|成績が上がり、|ダメージが|大きくなります', read: true, sel: '.mhqs .band small', when: (c) => c.hold === 'judge' },
  { id: 'crit', hold: 'crit', t: () => `クリティカル！||ダメージが|${BEAT_QUEST_CRIT.mul}倍です`, read: true, sel: '[data-beat-quest-crit="crit"] b,p[data-beat-quest-crit="crit"]', when: (c) => c.hold === 'crit' },
  { id: 'crit-how', hold: 'crit', t: () => `${BEAT_QUEST_GUIDE_HOLD.forced ? '今回は|必ず出ます。||ふだんは、|' : ''}MARVELOUS が|${BEAT_QUEST_CRIT.from === 50 ? '半分' : `${BEAT_QUEST_CRIT.from}%`}以上で、|出る事があります`, read: true, sel: '[data-beat-quest-crit="crit"] b,p[data-beat-quest-crit="crit"]', when: (c) => c.hold === 'crit' },
  { id: 'super', hold: 'super', t: () => `スーパー|クリティカル！||ダメージが|${BEAT_QUEST_CRIT.superMul}倍です`, read: true, sel: '[data-beat-quest-crit="super"]', when: (c) => c.hold === 'super' },
  { id: 'super-how', hold: 'super', t: () => `${BEAT_QUEST_GUIDE_HOLD.forced ? '今回は|必ず出ます。||ふだんは、|' : ''}全部|MARVELOUS なら|必ず出ます`, read: true, sel: '[data-beat-quest-crit="super"]', when: (c) => c.hold === 'super' },
  // 山場: もらった武器を装備する → その技
  { id: 'b3-wear', t: '「装備する」を|押す', tap: true, lock: true, sel: '[data-beat-quest-gift-wear]:enabled', when: (c) => c.guide && c.ep === 1 },
  { id: 'b3-arm', t: (x) => `${x.ownTech ? '自分' : beatQuestGuideGiftKind()}の技|「${x.name || ''}」を|押す`, tap: true, lock: true, later: true, sel: '[data-beat-quest-techs] .bqv-tech[data-tech-from="arm"]:enabled[aria-pressed="false"], [data-beat-quest-techs]:not(:has([data-tech-from="arm"]:enabled,[aria-pressed="true"])) .bqv-tech:not(.rest):enabled', when: (c) => c.guide && c.ep === 1 && c.boss && beatQuestCoachTurn(c) },
  { id: 'b3-go', t: (x) => `「${x.go || '攻撃する'}」を|押す`, tap: true, lock: true, also: 'b3-arm', sel: '[data-beat-quest-techs]:has(.bqv-tech[data-tech-from="arm"][aria-pressed="true"]) ~ .bqv-options [data-beat-quest-go]:enabled, [data-beat-quest-techs]:not(:has([data-tech-from="arm"]:enabled)):has(.bqv-tech:not(.rest)[aria-pressed="true"]) ~ .bqv-options [data-beat-quest-go]:enabled', when: (c) => c.guide && c.ep === 1 && c.boss && beatQuestCoachTurn(c) },
  // 山場の続き: 槍で満タンになった EX を撃つ → 次の技でトドメ
  { id: 'b3-gauge', t: '叩くと、|EX ゲージが|たまります。||満タンです', read: true, also: 'ex-gauge', sel: '[data-beat-quest-ex-pick]', when: (c) => beatQuestCoachEp1Ex(c) },
  { id: 'b3-ex', t: 'EX を|押す', tap: true, lock: true, later: true, also: 'ex-full', sel: '[data-beat-quest-ex-pick][aria-pressed="false"]', when: (c) => beatQuestCoachEp1Ex(c) },
  { id: 'b3-fire', t: '「EXを撃つ」を|押す', tap: true, lock: true, also: 'b3-ex', sel: '[data-beat-quest-ex-fire]', when: (c) => beatQuestCoachEp1Ex(c) },
  { id: 'b3-last', t: (x) => `「${x.go || '攻撃する'}」で${Math.min(window.innerWidth, window.innerHeight) <= 340 ? '||' : '|'}トドメ！`, tap: true, lock: true, sel: '[data-beat-quest-techs] ~ .bqv-options [data-beat-quest-go]:enabled', when: (c) => c.guide && c.ep === 1 && beatQuestCoachTurn(c) && beatQuestLessonLast(c.b) },
  // 使える技が減った時・倒せる時・EX
  { id: 'guts-low', t: 'ガッツが足りない技は、||「ガッツをためる」', tap: true, sel: '[data-beat-quest-techs]:has(.bqv-tech:disabled) [data-beat-quest-rest-pick]', when: (c) => c.ep >= 1 && c.ep <= 3 && beatQuestCoachTurn(c) },
  { id: 'guts-back', one: true, t: 'ガッツが|戻りました。||また技を|出せます', read: true, sel: '[data-beat-quest-mem].now .gt', when: (c) => c.guide && beatQuestCoachAlly(c) && c.seen.includes('guts-low') && beatQuestCoachRested(c.b) },
  // 第2話から(r1226-344)。減ったガッツ → もらった鈴などの助ける技 → 属性の得意・苦手。属性は、効き目のある仲間の番に、その札の印を指す(横は印の行が無いので、名前の隣の属性)
  { id: 'ep2-guts', one: true, t: '技を出すと、|ガッツが減ります。||強い技ほど、|多く使います', read: true, sel: '[data-beat-quest-mem].now .gt', when: (c) => c.guide && c.ep === 2 && beatQuestCoachAlly(c) && beatQuestCoachHits(c) >= 1 },
  { id: 'ep2-gift', one: true, also: 'help-tech', t: () => `${beatQuestGuideGiftKind(2)}の技です。||味方を|助けます。||上手に叩くほど、|よく効きます`, read: true, sel: '[data-beat-quest-techs] .bqv-tech[data-tech-from="arm"]:has([data-beat-quest-help]):enabled', when: (c) => c.guide && c.ep === 2 && c.boss && beatQuestCoachAlly(c) },
  { id: 'help-tech', one: true, t: '味方を|助ける技です。||上手に叩くほど、|よく効きます', read: true, sel: '[data-beat-quest-techs] .bqv-tech:has([data-beat-quest-help]):enabled', when: (c) => c.guide && c.ep >= 2 && beatQuestCoachAlly(c) && beatQuestCoachHits(c) >= 1 },
  { id: 'ep2-order', one: true, t: 'すばやさの|高い順に|動きます', read: true, near: 24, sel: ':is([data-beat-quest-order-wide],[data-beat-quest-order]):has(>:nth-child(2))', when: (c) => c.ep >= 2 && c.ep <= 5 && beatQuestCoachAlly(c) && c.b.members.length >= 2 }, // 仲間が入って2体になった話(r1226-347)
  { id: 'element', one: true, t: () => `得意な相手です。||ダメージが|${BEAT_QUEST_EL_MUL.good}倍に|なります`, read: true, near: 12, sel: '[data-beat-quest-mem].now [data-beat-quest-vs="good"],.bqp-wide [data-beat-quest-mem].now .nm[data-beat-quest-el-vs="good"]>b+*', when: (c) => c.ep >= 2 && beatQuestCoachAlly(c) && beatQuestCoachHits(c) >= 1 },
  { id: 'el-bad', one: true, t: () => `苦手な相手です。||ダメージが|${BEAT_QUEST_EL_MUL.bad}倍に|なります`, read: true, near: 12, sel: '[data-beat-quest-mem].now [data-beat-quest-vs="bad"],.bqp-wide [data-beat-quest-mem].now .nm[data-beat-quest-el-vs="bad"]>b+*', when: (c) => c.ep >= 2 && beatQuestCoachAlly(c) && beatQuestCoachHits(c) >= 1 },
  // 得意も苦手も出ないまま第4話まで来た人には、敵の苦手な属性の札で教える(教わらないまま進む人を作らない)
  { id: 'el-weak', one: true, t: () => `敵の苦手な|属性です。||この属性の|モンスターは、|ダメージが|${BEAT_QUEST_EL_MUL.good}倍です`, read: true, sel: '[data-beat-quest-weak]', when: (c) => c.ep >= 4 && beatQuestCoachAlly(c) && beatQuestCoachHits(c) >= 1 && !c.seen.includes('element') && !c.seen.includes('el-bad') },
  // 第3話から先(r1226-344)。初めて起きた番に教える。first … その話を初めて遊んでいる時だけ。selected … 選んでいる技だけを指す(選ばないまま第6話まで来た人には、選ぶ前でも教える)
  { id: 'hate', one: true, t: () => (beatQuestCoachWide() ? '敵が|次に狙う|仲間です。||活躍した|仲間ほど、|狙われます' : '火の印が|多い仲間ほど、||敵に|狙われます'), read: true, near: 3, sel: '[data-beat-quest-mem] [data-beat-quest-hate],.bqp-wide .bqp-next img', when: (c) => c.first && c.ep >= 4 && beatQuestCoachAlly(c) && beatQuestCoachHits(c) >= 1 && c.b.members.length >= 2 && (c.b.hate || []).some((h) => beatQuestHateLevel(h) >= 1) },
  { id: 'cover', one: true, t: 'ほかの仲間の|ダメージを、||代わりに|受ける技です', read: true, sel: '[data-beat-quest-techs] .bqv-tech[data-bq-cover]', when: (c) => c.first && c.ep >= 3 && beatQuestCoachAlly(c) && c.b.members.length >= 2 && beatQuestCoachSelected('[data-bq-cover]', c) },
  { id: 'weaken', one: true, t: '敵を|弱らせる|技です。||印が付いている間、|効きます', read: true, sel: '[data-beat-quest-techs] .bqv-tech[data-bq-tone="debuff"]', when: (c) => c.first && c.ep >= 3 && beatQuestCoachAlly(c) && beatQuestCoachSelected('[data-bq-tone="debuff"]', c) },
  // 大技の構え(第7話から・r1226-319・359)。敵の番に守りの技を選ぶと「防御」をしない扱いで、受けるダメージが大きい。味方の番のうちに守りの技か弱らせる技を使い、敵の番は「防御」を選ぶ
  { id: 'brace', t: '次は|大技です。||先に|守りの技か、|弱らせる技を|使うと、||受け止められます', read: true, near: 4, sel: '.bqp-next:has([data-beat-quest-brace]),[data-beat-quest-brace]', when: (c) => c.first && beatQuestCoachAlly(c) && beatQuestBraceNow(c.b) && !beatQuestBraceReady(c.b) },
  { id: 'brace-tech', t: '先に、|この技を|使います', tap: true, sel: '[data-beat-quest-techs] .bqv-tech[aria-pressed="false"]:enabled:has([data-beat-quest-tech-brace])', when: (c) => c.first && c.seen.includes('brace') && beatQuestCoachAlly(c) && beatQuestBraceNow(c.b) && !beatQuestBraceReady(c.b) },
  { id: 'brace-guard', t: '受け止める|用意が|できました。||敵の番は、|「防御」を|選びます', read: true, sel: '[data-beat-quest-guard-pick]', when: (c) => c.first && c.seen.includes('brace') && beatQuestCoachTurn(c) && beatQuestTurnNow(c.b)?.who === 'foe' && beatQuestBraceNow(c.b) && beatQuestBraceReady(c.b) },
  { id: 'kill-able', one: true, t: '「撃破」と|出たら、||倒せる|チャンスです', read: true, sel: '[data-beat-quest-pred] [data-beat-quest-kill]', when: (c) => c.ep >= 2 && c.ep <= 3 && beatQuestCoachAlly(c) && c.b.log.length >= 1 }, // 第1話はクリティカルと EX を先に教える(表 SHIKUMI-HYOU.md)
  { id: 'ex-full', t: 'EX が満タン。|押すと|撃てます', tap: true, sel: '[data-beat-quest-ex-pick]', when: (c) => beatQuestCoachTurn(c) && !(c.guide && c.ep === 1) },
  // 合体技(r1226-344・347)。2体の EX が初めて一緒に満タンになった番: 2体とも押す → 撃つ
  { id: 'combo', t: '2体とも|押すと、|合体技！', tap: true, later: true, sel: '[data-beat-quest-ex-pick][aria-pressed="false"]', when: (c) => beatQuestCoachTurn(c) && beatQuestExReady(c.b).length >= 2 && beatQuestCoachExPicked() < 2 },
  { id: 'combo-fire', t: () => `「${beatQuestCoachExPicked()}体で撃つ」を|押す`, tap: true, also: 'combo', sel: '[data-beat-quest-ex-fire]', when: (c) => beatQuestCoachTurn(c) && beatQuestCoachExPicked() >= 2 },
  { id: 'ex-gauge', one: true, t: 'EX ゲージ。|叩くとたまり、|満タンで|大技を撃てます', read: true, sel: '[data-beat-quest-ex-gauge]:not([data-beat-quest-ex-gauge="0"])', when: (c) => beatQuestCoachTurn(c) && c.b.log.length >= 1 && !(c.guide && c.ep === 1) }, // 第1話は、山場の b3-gauge で教える
  { id: 'ep1-exp', t: '叩いた分だけ、|経験値が入ります', read: true, sel: '[data-beat-quest-run-result] .exps', when: (c) => c.resultStory === 1 },
  // 次の話へ(第3話の入口まで): 地図を開く → 話の点 → 出発
  // 推奨の数字(通し点検 N36)。地図に初めて出た時に1回
  { id: 'map-rec', t: '総合力が|「推奨」より|高いと、|譜面が|やさしくなります', read: true, sel: '[data-beat-quest-map-card] [data-beat-quest-force]', when: (c) => c.guide && c.next >= 2 },
  { id: 'next2-spot', t: '次は|第2話を|押す', tap: true, lock: true, later: true, sel: '[data-beat-quest-story-ep="2"][data-open]:not([data-done]):not([aria-pressed="true"])', when: (c) => c.guide && c.next === 2 },
  { id: 'next2-go', t: '「出発」を|押す', tap: true, lock: true, also: 'next2-spot', sel: '.mhbq-map:has([data-beat-quest-story-ep="2"][data-open][aria-pressed="true"]) [data-beat-quest-map-go]:enabled', when: (c) => c.guide && c.next === 2 },
  { id: 'ep3-techs', t: '戦いで使う技は、|ここで選べます', tap: true, sel: '[data-beat-quest-techs-open],[data-beat-quest-map-techs-open]', when: (c) => c.story && c.story.cleared.includes(2) },
  { id: 'next3-spot', t: '次は|第3話を|押す', tap: true, lock: true, later: true, sel: '[data-beat-quest-story-ep="3"][data-open]:not([data-done]):not([aria-pressed="true"])', when: (c) => c.guide && c.next === 3 },
  { id: 'next3-go', t: '「出発」を|押す', tap: true, lock: true, also: 'next3-spot', sel: '.mhbq-map:has([data-beat-quest-story-ep="3"][data-open][aria-pressed="true"]) [data-beat-quest-map-go]:enabled', when: (c) => c.guide && c.next === 3 },
  { id: 'wpn-drop', t: '初めての武器。|装備すると、|この武器の技を|使えます', read: true, sel: '[data-beat-quest-loot-ready] [data-beat-quest-drop-weapon]', when: (c) => !c.noGear && c.ep !== 1 },
  { id: 'drops', t: '戦利品を|1つ選ぶ', tap: '[data-beat-quest-result-drop]', sel: '[data-beat-quest-run-result] [data-beat-quest-loot-ready]', when: (c) => !c.noGear },
  // 結果と地図(第4話から先)
  { id: 'rank', t: '数字が|大きいほど、|強い装備です。||Ⅰ → Ⅱ → Ⅲ', read: true, near: 12, sel: '.bqlo[data-ready="1"][data-sel="0"] .bqlo-card [data-bq-rank],[data-bq-rank]:not(.bqlo *),.mhqg-tile .tr:not([data-bq-rank])' /* 戦利品は、カードが並んだ所(選ぶ前)だけ。選んだ後は、紙の▲を見てもらう */, when: (c) => !c.noGear && !!c.story && c.story.cleared.includes(3) },
  // 刻印と、武器の名前・色(r1226-622)。初めて◆を見た時・初めて武器の詳細を開いた時
  { id: 'insc', t: '◆は、|刻印の数です。||武器に付く、|特別な効果です', read: true, near: 6, sel: '.bqgb-g [data-beat-quest-arm-insc-n],.mhqg-tile.bag [data-beat-quest-arm-insc-n]', when: (c) => !c.noGear },
  { id: 'mine', t: '武器の|名前と色を|変えられます', read: true, sel: '[data-beat-quest-arm-detail-name]', when: (c) => !c.noGear },
  { id: 'shared-exp', t: '共有経験値は、|「ステータス」で、||好きな仲間に|振れます', read: true, sel: '[data-beat-quest-shared-exp]', when: () => true },
  { id: 'lap', t: 'クリアした話は、|何度でも|戦えます', read: true, sel: '.road-dots button.done:nth-child(5)', when: () => false },
  { id: 'gear', t: '拾った物は、|「装備」で|付けられます', tap: true, sel: '[data-beat-quest-gear-open]', when: (c) => !c.noGear && c.seen.includes('drops') },
  { id: 'train', t: '修行の場。|Lv を上げられます', read: true, sel: '[data-beat-quest-train][data-open]', when: () => false },
  { id: 'weekly', t: '週替わりの|強い相手です。|ダメージで|順位が付きます', read: true, sel: '[data-beat-quest-start]', when: () => false },
  // 装備の仕組み(LEVEL-AND-TECH-PLAN.md §16-11・社長 12/14「装備とかその辺の仕組みが変わるなら、チュートリアルを足さないとね」)。初めての場面ごとに1つ
  { id: 'gear-slots', t: '武器は|使える技が増え、|ほかの枠は|能力が上がります', read: true, sel: ':is([data-beat-quest-gear="loadout"],[data-beat-quest-gear="board"]) [data-beat-quest-gear-slots]', when: (c) => !c.noGear },
  { id: 'gear-sub', t: 'サブ武器の技も、|1本につき1つ|使えます', read: true, sel: '[data-beat-quest-gear-subs] figure:not(.shut) [data-beat-quest-gear-sub]', when: (c) => !c.noGear && c.seen.includes('gear-slots') },
  { id: 'tech-wpn', t: '武器の技も|選べます。|強い技ほど、|譜面が|難しくなります', read: true, sel: '[data-beat-quest-tech-sheet] .mhqb-tech:has(em.wp)', when: (c) => !c.noGear },
  // ステータスの画面を初めて開いた時(r1226-336)
  { id: 'status-tech', t: '戦いで使う技は、|ここで|付け替えられます', read: true, sel: '[data-beat-quest-status-tech]', when: () => true },
  { id: 'status-exp', t: '共有経験値を|振ると、|Lv が|上がります', read: true, sel: '[data-beat-quest-status] [data-beat-quest-share-open]:enabled', when: (c) => c.seen.includes('status-tech') },
  { id: 'tech-arm', t: '武器の技は、|持っている武器で|決まります。||強い技ほど、|譜面が|難しくなります', read: true, near: 2, sel: '[data-beat-quest-tech-sheet="arms"] [data-tech-from="arm"]', when: (c) => !c.noGear },
  { id: 'wpn-up', t: '熟練で、|武器の技が|進化しました。|前の段も|選べます', read: true, sel: '[data-beat-quest-gear-wield]', when: (c) => !c.noGear && c.wup },
  { id: 'forge', t: 'かけらを使うと、|選んだ装備が|強くなります', read: true, sel: '[data-beat-quest-gear-forge-tabs],[data-beat-quest-wforge-tabs]', when: (c) => !c.noGear },
]);
const BEAT_QUEST_TUTORIAL_WHO = Object.freeze({ takt: 'タクト', mua: 'みゅあ' });
// はじめての戦いの最初の番か、もらった武器の技を初めて選ぶ山場の番か(戦いの画面が、何も選ばずに始めるかを決める)。印を読めていない時・案内をやめた人・もう攻撃した人は、今までどおり最初から1つ選ぶ
const beatQuestFirstPickOn = (run) => !!(run && run.story === 1 && run.firstClear && !run.ended && beatQuestGuideCache && !beatQuestGuideCache.stop && beatQuestTutorialCache && (!beatQuestTutorialCache.seen.includes('b1-go') || (run.step === run.foes.length - 1 && !beatQuestTutorialCache.seen.includes('b3-go'))));
// 出ている物のうち、見えている最初の1つ(隠れた要素・大きさ0は指さない)
// 画面の名前の所(「案内をやめる」をここに重ねて出す。押す物が無い所)
// 窓の中を指す時の「案内をやめる」の席: 画面の名前の所が窓に隠れない時は、そのまま(null)。窓が上まで来る時(横)は、窓の題の行の左はし(まん中の題に重ねない)
//   題の字までの空きが狭い画面(320幅)では、札をその空きに収まる幅まで細くする
const beatQuestCoachSheetRoom = (h, left) => { const t = h.querySelector('h3'); if (!t) return 116; const g = document.createRange(); g.selectNodeContents(t); const r = beatQuestCoachRectOf(g); return r.width > 0 ? Math.max(84, Math.min(116, r.left - left - 12)) : 116; };
const beatQuestCoachSheetHead = (el, head) => { const d = el.closest('[role="dialog"]'), h = d && d.querySelector('.mh-msheet-hd'), q = h ? beatQuestCoachRectOf(h) : null; return q && q.width > 240 && q.top < (head ? head.top + head.height / 2 : 26) + 20 ? { left: q.left + 6, top: q.top, width: beatQuestCoachSheetRoom(h, q.left), height: q.height } : null; };
const beatQuestCoachHead = () => { const el = document.querySelector('.mhbq .mh-screen-head h2,.mhbq-map .mh-screen-head h2,.mhqg .mh-screen-head h2,.mh-screen-head h2'), q = el ? beatQuestCoachRectOf(el) : null; if (q && q.width > 4) return { left: q.left, top: q.top, width: q.width, height: q.height };
  const t = document.querySelector('.bqr-head [data-rhythm-orientation-toggle]'), b = t ? beatQuestCoachRectOf(t) : null; return b && b.width > 4 ? { left: b.left - 124, top: b.top, width: 116, height: b.height } : null; // 話の結果は、縦横ボタンの左どなり
};
// 吹き出しをのせたくない物。w … のせた時の重さ(大きいほど避ける)。head … 絵の上の何割を顔として見るか。tap … 押してもらう案内の時だけ(読むだけの紙は、次へで消える)
const BEAT_QUEST_GUIDE_KEEP = Object.freeze([
  { sel: '.bqp-foe-art', w: 6 }, { sel: '.bqp-allies .f', w: 6, head: 0.6 }, { sel: '.bqp-allies .f', w: 1 },
  { sel: '.bqp-plate,.bqp-pred,.bqp-next', w: 3 }, { sel: '[data-beat-quest-mem]', w: 2.4 }, { sel: '.bqp-mem .nm b', w: 9 }, { sel: '.bqp-mem .lf', w: 4 }, { sel: '.bqp-mem .lf b', w: 4, tap: 1 } /* 矢印は、ライフの数字の無い所へ */ /* 味方の名前とライフ */, { sel: '.bqp-order,.bqp-sub', w: 1 },
  { sel: '.bqv-panel .bqv-tech,[data-beat-quest-guard-acts] [aria-pressed]', w: 0.6 }, { sel: '.bqv-panel .bqv-tech:not(.rest)', w: 1.2, tap: 1 } /* 技の札(威力とガッツの数字)。空いている所か、「ガッツをためる」の所へ */, { sel: '.bqv-panel .bqv-tech[aria-pressed="true"]:not(.rest)', w: 2, tap: 1 }, { sel: '.bqv-panel .bqv-tech b>em', w: 1.2 }, { sel: '.bqv-panel .bqv-tech:not(.rest) b>em', w: 4.9, tap: 1 } /* ほかの技の名前。5 以上にすると、矢印が消える */, { sel: '.bqv-panel [data-beat-quest-go],.bqv-panel [data-beat-quest-guard]', w: 5 },
  { sel: '.mh-screen-head button', w: 3 }, { sel: '.mhbq-map-card :is(b,p,dl,img,small,span),[data-beat-quest-map-go]', w: 2 }, { sel: '[data-beat-quest-story-ep]', w: 1.5 },
  { sel: '[data-beat-quest-ex-now] :is(em,b)', w: 5 }, { sel: '[data-beat-quest-ex-now] small', w: 2 }, { sel: '.bqp-mem .nm', w: 12, tap: 1 } /* 名前・属性・Lv の行(押してもらう紙は長く残る) */, { sel: '.bqx-p .tt :is(strong,small,b)', w: 6 } /* EX の名前とダメージ */, { sel: '.bqx-p .fxs :is(em,small)', w: 6 } /* EX の効果と成績 */, { sel: '.bqv-panel .head h3 span,.bqv-panel .head h3:not(:has(span))', w: 2.5 } /* だれの番か・敵の技の名前 */, { sel: '.bqv-panel .head button', w: 0.8 }, { sel: '.bqx-p .who', w: 0.5, head: 0.6 },
  { sel: '.mhqs .hit-readout :is(.num,.critlbl,.bqp-brk),[data-bq-plain] p', w: 6 }, { sel: '[data-bq-body]', w: 5 } /* 止めた場面の、味方と敵の体 */, { sel: '.mhqs .shake .hero', w: 3, head: 0.6 }, { sel: '.mhqs .shake .foe .art', w: 3, head: 0.6 }, { sel: '.mhqs .band,.mhqs .bqp-foe-nm,.mhqs .ui .foe>.hp,.mhqs .bqp-brk', w: 3 },
  { sel: '[data-beat-quest-result-title]>b,[data-beat-quest-result-title]>small,.bqlo-paper .had,.bqlo-paper .note,.bqlo-cards[data-bq-drop-capacity-coach]+.bqlo-paper .lead', w: 6 } /* 何話をクリアしたか、先に手に入れた物 */,
  { sel: '.bqlo-paper .sc,.bqlo-ft>.go', w: 12 } /* 戦利品の▲と「受け取る」 */, { sel: '.bqlo-card :is(.it,.tx)', w: 4 } /* 品の絵と字。空いている紙の上へ */,
  { sel: '.mhbq-result .cards>*,.mhbq-result .exps,.mhbq-result .mhbq-ft', w: 2 },
]);
const BEAT_QUEST_GUIDE_KEEP_DIALOG = Object.freeze([{ sel: '.mh-msheet-hd,p,dl,h2,h3,button,img,small,li', w: 4 }]); // 窓の中を指す時は、窓の文と絵とボタン
const beatQuestGuideKeep = (el, tap = false) => {
  const dlg = el.closest('[role="dialog"]'), scene = el.closest('.mhqs,[data-bq-plain]') /* 技の場面を指す時は、後ろに隠れている戦いの画面の物を数えない */, out = [], sn = (v) => Math.round(v / 6) * 6; // 息づかいの小さな動きで置き直さない
  (dlg ? BEAT_QUEST_GUIDE_KEEP_DIALOG : BEAT_QUEST_GUIDE_KEEP).filter((k) => !k.tap || tap).forEach((k) => beatQuestGuideFind(k.sel, dlg || document).forEach((x) => {
    if (x === el || x.contains(el) || el.contains(x) || out.length >= 60 || (scene && !scene.contains(x))) return;
    const r = beatQuestCoachRectOf(x); if (r.width > 4 && r.height > 4) out.push({ l: sn(r.left), t: sn(r.top), r: sn(r.right), b: sn(r.top + r.height * (k.head || 1)), w: k.w });
  }));
  return out;
};
// 案内の指す物を探す。:has() を知らない古い Android(Chrome 104 まで)では探せずに止まるので、その案内だけ出さない
const beatQuestGuideFind = (sel, root = document) => { try { return [...root.querySelectorAll(sel)]; } catch (_) { return []; } };
const beatQuestTutorialTarget = (sel, stepId, tapSel, full = false) => {
  if (typeof document === 'undefined') return null;
  for (const el of beatQuestGuideFind(sel)) {
    const r = el.getBoundingClientRect(); if (!(r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < window.innerHeight)) continue;
    // 技一覧の下端に数pxだけ出た行はまだ押せない。中央が隠れていれば、案内のスクロールに任せる。
    if (tapSel && el.matches('[data-beat-quest-tech-row]') && !el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))) continue;
    // 演出などの上に重なった物に隠れていたら指さない(案内の枠と吹き出しは押せない作りなので、下の物が拾える)
    const x = Math.max(1, Math.min(window.innerWidth - 2, r.left + r.width / 2)), y = Math.max(1, Math.min(window.innerHeight - 2, r.top + Math.min(r.height / 2, 24)));
    const top = document.elementFromPoint(x, y); if (top && !el.contains(top) && !top.contains(el) && !(['kill-able', 'b1-dmg', 'b2-num', 'hate', 'brace'].includes(stepId) && el.closest('.bqp-field')?.contains(top)) && !(BEAT_QUEST_GUIDE_HOLD.id && el.closest('.mhqs,[data-bq-plain]')?.contains(top))) continue; // 予想の字・技の場面の字は押せない物なので、下の絵が拾われる
    // 窓(技セットなど)の中の物を指すときは、案内を窓より手前に出す(dlg)
    let shown = beatQuestCoachRotated() ? beatQuestCoachRectOf(el) : r;
    const tab = el.querySelector(':scope>[data-beat-quest-tech-brace]'); if (tab) { const o = beatQuestCoachRotated() ? beatQuestCoachRectOf(tab) : tab.getBoundingClientRect(), t = Math.min(shown.top, o.top); shown = { left: shown.left, right: shown.right, width: shown.width, bottom: shown.bottom, top: t, height: shown.bottom - t }; } // 札の上にはみ出す印(受け止められる)も、金ぶちの中へ入れる
    // 結果の戦利品: 囲みは、送れる本文の見えている所まで。下の「受け取らない」を囲まない
    const pane = stepId === 'drops' ? el.closest('.mhbq-body,.bqlo-in') : null, box = pane ? beatQuestCoachRectOf(pane) : null;
    if (box) { const top = Math.max(shown.top, box.top), bottom = Math.min(shown.bottom, box.bottom); if (bottom - top > 24) shown = { left: shown.left, right: shown.right, width: shown.width, top, bottom, height: bottom - top }; }
    return { left: shown.left, top: shown.top, width: shown.width, height: shown.height, bottom: shown.bottom, right: shown.right, keep: full ? beatQuestGuideKeep(el, !!tapSel) : null, turned: beatQuestCoachRotated(), head: beatQuestCoachHead(), at: typeof tapSel === 'string' && beatQuestGuideFind(tapSel)[0] ? beatQuestCoachRectOf(beatQuestGuideFind(tapSel)[0]) : null, el, go: el.getAttribute('data-beat-quest-go') || '', name: el.getAttribute('data-tech-name') || '', dlg: !!el.closest('[role="dialog"]'), hd: beatQuestCoachSheetHead(el, beatQuestCoachHead()) };
  }
  return null;
};
// 演奏の頭の説明(社長 12/15「説明中にノーツが流れてくる。まず説明して、そのあとに『叩いてみて』」・攻め・守り・わざとガッツ、説明が出るたび同じ)。
//   演奏の部品は曲を鳴らす直前に beatQuestPlayGate(quest) を呼び、Promise が返ったら済むまで曲もノーツも始めない(30-rhythm-play.jsx)。
//   説明は演奏の部品の手前(BeatQuestPlayGateView)に出し、「次へ」で「叩いてみて！」に替えて動き出す。1つの説明は1回だけ(遊び方の案内と同じ印 mh_beat_quest_open_tutorial_v2 の seen)。
//   物語の頭(第1〜3話)だけで出す(もう先へ進んでいる人には出さない)
// 吹き出しと矢印の置き場所を決める(画面を見ない計算だけ。検査は tools/mode/beat-quest-guide-place-check.js)
//   at 指す物 / box 吹き出しの大きさ / vw・vh 見えている画面 / head 画面の頭の下の端 / keep 避ける物
//   返す値: 押す { bubble:[左,上], arrow:[左,上], up … 矢印が下向き } / 読む { bubble:[左,上], line … 指す物とつなぐ線 }
//   side … 左右の切り欠きの幅 [左, 右]。吹き出しは、その内側に置く
const beatQuestGuidePlace = ({ tap, at, label = null, beforeQuit = 0, pad = 4, box, vw, vh, head = 0, keep = [], side: [SL, SR] = [0, 0], near: NEAR = 1 }) => { // near … 読む紙を、指す物の近くへ寄せる強さ(遠くの小さな物を指す時に、線が画面を縦に横切らないように)
  const a = { l: at.left - pad, t: at.top - pad, r: at.left + at.width + pad, b: at.top + at.height + pad }, M = 8, AW = 44, AH = 40;
  const over = (x, y, w, h) => { let sum = 0; for (const k of [...keep, { ...a, w: NEAR > 1 ? 60 : 8 }]) { const ow = Math.min(x + w, k.r) - Math.max(x, k.l), oh = Math.min(y + h, k.b) - Math.max(y, k.t); if (ow > 0 && oh > 0) sum += k.w * ((ow * oh) / (w * h) + 0.15); } return sum; };
  const X0 = M + SL, X1 = vw - M - SR, fits = (x, y, w, h) => x >= X0 && y >= 4 && x + w <= X1 && y + h <= vh - 4, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  let best = null; const take = (cost, x) => { if (!best || cost < best.cost - 1e-6) best = { cost, ...x }; };
  if (tap) {
    // 横で題の横に十分な余白がない時は、置き換える文と同じ位置を使う。枠はそのまま。
    if (label && vw > vh) {
      const x = label.left + (label.width - box.w) / 2, y = label.top + (label.height - box.h) / 2;
      if (fits(x, y, box.w, box.h) && !over(x, y, box.w, box.h)) return { bubble: [x, y] };
    }
    // 満杯で上の空きが少ない縦では、下にある所持品や注意書きを覆う前に、副題の右の空きを調べる。
    if (beforeQuit && vw <= vh && a.t < 2 * AH + box.h + M) {
      const x = X1 - box.w, y = a.t - box.h - 4;
      if (fits(x, y, box.w, box.h) && !over(x, y, box.w, box.h)) return { bubble: [x, y] };
    }
    // 満杯のときは紙に残す文が違う。横の題と「案内をやめる」の間が空いていれば、そこへ置く。
    if (beforeQuit && vw > vh && a.t >= box.h + 8) {
      const y = (a.t - box.h) / 2;
      for (let x = Math.min(X1, beforeQuit - 8) - box.w; x >= X0; x -= 6) {
        if (!over(x, y, box.w, box.h)) return { bubble: [x, y] };
      }
    }
    for (const up of [true, false]) for (const f of [a.r - a.l < 170 ? 0.5 : 1, 0.5, 0, 0.9, 0.8, 0.7, 0.6, 0.4, 0.3, 0.2, 0.1, ...Array.from({ length: 49 }, (_, n) => (n + 1) / 50 /* 字と字の狭いすき間へも入れる */)]) { // ふつうは初めの所。字に乗る時だけ、すき間へずらす
      const ax = clamp(a.l + 30 + (a.r - a.l - 60) * f, 26, vw - 26) - AW / 2, ay = up ? a.t - AH - 3 : a.b + 3, side = (up ? 0 : 0.2) + (f % 0.5 ? 0.05 : 0); // 上を先に見る
      if (ay < 2 || ay + AH > vh - 2) continue;
      const by = clamp(ay + (AH - box.h) / 2, 4, vh - 4 - box.h), near = up ? by + box.h <= a.t : by >= a.b, spots = [];
      if (near) spots.push([ax + AW + 4, by, 0], [ax - 4 - box.w, by, 0]);
      [0, 12, 24, 36, 56, 80, 104].forEach((d) => spots.push([clamp(ax + AW / 2 - box.w / 2, X0, X1 - box.w), up ? ay - box.h - 4 - d : ay + AH + 4 + d, 0.25 + d / 200], ...[0.15, 0.85].map((g) => [clamp(ax + AW / 2 - box.w * g, X0, X1 - box.w), up ? ay - box.h - 4 - d : ay + AH + 4 + d, 0.32 + d / 200]))); // 横に入らない時は、矢印の先へ積む(紙は左右へもずらす)
      spots.forEach(([x, y, c]) => { if (fits(x, y, box.w, box.h)) take(over(x, y, box.w, box.h) + over(ax + 9, ay, AW - 18, AH) * 0.6 /* 矢印の絵の、左右の余白は数えない */ + side + c, { bubble: [x, y], arrow: [ax, ay], up }); });
    }
    // どこへ置いても矢印が大事な字(重さ5以上)にかかる時は、矢印を出さず、金ぶちと紙だけにする
    if (best && keep.some((k) => k.w >= 5 && k.w < 9 && Math.min(best.arrow[0] + AW - 9, k.r) - Math.max(best.arrow[0] + 9, k.l) > 2 && Math.min(best.arrow[1] + AH, k.b) - Math.max(best.arrow[1], k.t) > 4)) best = { ...best, arrow: null };
    if (!best) { const up = a.t > vh - a.b, ax = clamp((a.l + a.r) / 2, 26, vw - 26) - AW / 2; best = { bubble: [clamp(ax + AW + 4, X0, Math.max(X0, X1 - box.w)), clamp(up ? a.t - box.h - 4 : a.b + 4, 4, Math.max(4, vh - 4 - box.h))], arrow: [ax, clamp(up ? a.t - AH - 3 : a.b + 3, 2, vh - AH - 2)], up }; }
    return best;
  }
  const xs = [clamp((a.l + a.r) / 2 - box.w / 2, X0, X1 - box.w), a.l, a.r - box.w, a.r + 10, a.l - 10 - box.w], ys = [a.t - 10 - box.h, a.b + 10, (a.t + a.b) / 2 - box.h / 2];
  for (let x = X0; x + box.w <= X1; x += 12) xs.push(x); for (let y = 4; y + box.h <= vh - 4; y += 4) ys.push(y);
  for (const x of xs) for (const y of ys) {
    if (!fits(x, y, box.w, box.h) || (y < head && y + box.h > 0)) continue;
    const dx = Math.max(0, a.l - x - box.w, x - a.r), dy = Math.max(0, a.t - y - box.h, y - a.b), mid = Math.abs(x + box.w / 2 - (a.l + a.r) / 2) / vw;
    take(over(x, y, box.w, box.h) + NEAR * (dx + dy) / Math.max(vw, vh) + (dx && dy ? 0.5 : 0) + mid * 0.1, { bubble: [x, y] });
  }
  if (!best) best = { bubble: [clamp(a.l, X0, Math.max(X0, X1 - box.w)), clamp(a.b + 10, 4, Math.max(4, vh - 4 - box.h))] };
  // 指す物から離れた時だけ、細い線でつなぐ
  const [x, y] = best.bubble, L = Math.max(a.l, x) + 14, R = Math.min(a.r, x + box.w) - 14, T = Math.max(a.t, y) + 10, B = Math.min(a.b, y + box.h) - 10;
  // 縦の線は、できるだけ字や絵の無い所を通す
  const lineX = (y0, y1) => { let bx = (L + R) / 2, bc = Infinity; for (let d = 0; d <= (R - L) / 2; d += 2) for (const x0 of [(L + R) / 2 + d, (L + R) / 2 - d]) { const c = keep.reduce((n, k) => n + (x0 > k.l - 2 && x0 < k.r + 2 && k.t < y1 && k.b > y0 ? k.w : 0), 0); if (c < bc) { bc = c; bx = x0; } } return bx; };
  if (R >= L && y >= a.b + 6) best.line = [lineX(a.b, y), a.b, 0, y - a.b]; else if (R >= L && y + box.h <= a.t - 6) best.line = [lineX(y + box.h, a.t), y + box.h, 0, a.t - y - box.h];
  else if (B >= T && x >= a.r + 6) best.line = [a.r, (T + B) / 2, x - a.r, 0]; else if (B >= T && x + box.w <= a.l - 6) best.line = [x + box.w, (T + B) / 2, a.l - x - box.w, 0];
  // どこを通しても、線が顔・名前・技の札などの字を横切る時は、線を出さず、金ぶちと紙だけにする(縦で、ライガーの顔と名前の上を通っていた)
  if (best.line) { const [lx, ly, lw, lh] = best.line; if (keep.some((k) => k.w >= 0.6 && Math.min(lx + lw + 2, k.r) - Math.max(lx - 2, k.l) > (lw ? 6 : 0) && Math.min(ly + lh + 2, k.b) - Math.max(ly - 2, k.t) > (lh ? 6 : 0))) delete best.line; }
  return best;
};
const beatQuestCoachRotated = viewTurned;
const beatQuestCoachRectOf = viewRectOf;
const beatQuestCoachHost = () => (typeof rotationAwarePortalTarget === 'function' ? rotationAwarePortalTarget() : document.body) || document.body;
const BEAT_QUEST_PLAY_GATE_STEPS = Object.freeze([
  { id: 'ep1-notes', who: 'mua', lines: ['流れてくる音符を、|叩くたびに攻撃だよ！'], when: (q) => q.ep === 1 && !q.foe && !q.sup },
  // クリティカルとスーパークリティカルは、出た時に止めて教える(段の表の crit・super・r1226-344)
  { id: 'play-guard', who: 'mua', lines: ['敵の攻撃も音符で飛んでくるよ！', '叩いた分だけ、|ダメージを防げるの', 'よく防げると、|「GREAT GUARD!」と|出るよ！'], when: (q) => q.ep >= 1 && q.ep <= 3 && q.foe },
  { id: 'play-support', who: 'takt', lines: ['回復や応援のわざも、音符を叩いて出します', '上手に叩くほど、よく効きます'], when: (q) => q.ep >= 1 && q.ep <= 3 && q.sup },
]);
// 初めて来る音符の押し方(通し点検 N23)。その音符が入る演奏の前に、動く見本1つと一言で見せる。1種類につき1回だけ。モンヒロビートを1曲でも遊んだ人には出さない
const BEAT_QUEST_NOTE_STEPS = Object.freeze([
  { id: 'note-hold', kind: 'hold', who: 'takt', lines: ['押し続ける音符です。', '帯が終わるまで、|指を離さないでください'] },
  { id: 'note-slide', kind: 'slide', who: 'takt', lines: ['なぞる音符です。', '指を付けたまま、|帯のとおりに|動かしてください'] },
  { id: 'note-flick', kind: 'flick', who: 'takt', lines: ['はじく音符です。', '叩いた指を、|そのまま矢印の向きへ|はらってください'] },
  { id: 'note-sky', kind: 'sky', who: 'takt', lines: ['線が2本になりました。', '赤い音符は、|上の線で|叩いてください'] },
]);
const beatQuestNoteKinds = (notes) => [...new Set((Array.isArray(notes) ? notes : []).map((n) => (n.skyHeight ? 'sky' : { HOLD: 'hold', SLIDE: 'slide', FLICK: 'flick' }[n.type] || 'tap')))];
let beatQuestRhythmPlayed = null; // モンヒロビートの自己ベストが1つでもあるか。読めない間は null(出さない・待たせない)
const beatQuestRhythmPlayedLoad = async () => {
  if (beatQuestRhythmPlayed !== null) return;
  try { const all = await loadRhythmBestRecordsNow(); beatQuestRhythmPlayed = Object.values(all || {}).some((s) => s && typeof s === 'object' && Object.values(s).some((r) => !!(r && r.played))); } catch (_) { /* 読めなければ出さない */ }
};
// 動く見本。音符の絵は演奏の画面と同じ描き方(RhythmNoteSwatch)
const BEAT_QUEST_NOTE_ART = Object.freeze({ tap: 'TAP', hold: 'HOLD', slide: 'SLIDE', flick: 'FLICK_RIGHT', sky: 'SKY_TAP' });
const BeatQuestNoteDemo = ({ kind }) => (
  <div className="bqnd" data-bq-note-demo={kind} role="img" aria-label="叩き方の見本">
    {kind === 'sky' ? <i className="ln up" /> : null}<i className="ln" />
    <div className="win"><span className="nt"><RhythmNoteSwatch kind={BEAT_QUEST_NOTE_ART[kind]} width={120} height={94} /></span></div>
    <i className="hit" /><i className="fg"><svg viewBox="0 0 42 50" width="42" height="50" aria-hidden="true"><path d="M14 7a6 6 0 0 1 12 0v15l9 3a5 5 0 0 1 4 6l-3 16H15L4 32a4.5 4.5 0 0 1 6-6l4 3Z" fill="#fff3d5" stroke="#3a1a0c" strokeWidth="2.5" strokeLinejoin="round" /></svg></i>
  </div>
);
const BEAT_QUEST_PLAY_GATE = { cur: null, subs: new Set() }; // cur … { step, rest(この後に続けて見せる物), quest, resolve }
const beatQuestPlayGateEmit = () => { BEAT_QUEST_PLAY_GATE.subs.forEach((f) => { try { f(BEAT_QUEST_PLAY_GATE.cur); } catch (_) { /* 外れた部品 */ } }); };
// 「次へ」。続きがあれば次の説明に替え、無ければ演奏を始める。all … 続きも見せずに終わる(やめた時・演奏を離れた時)。返す値 … 演奏が始まるか
const beatQuestPlayGateEnd = (all = false) => {
  const cur = BEAT_QUEST_PLAY_GATE.cur; if (!cur) return false; if (!beatQuestGuideHere(cur.owner)) { BEAT_QUEST_PLAY_GATE.cur=null; beatQuestPlayGateEmit(); cur.resolve(false); return false; } void beatQuestTutorialMark(cur.step.id);
  const [step, ...rest] = all ? [] : cur.rest || []; BEAT_QUEST_PLAY_GATE.cur = step ? { ...cur, step, rest } : null;
  beatQuestPlayGateEmit(); if (!step) cur.resolve(true); return !step;
};
// 説明が要らない番は null(待たない)。読めない・印が読めていないときも出さない(遊びは止めない)
const beatQuestPlayGate = (quest) => {
  const tut = beatQuestTutorialCache;
  if (!quest || !quest.turn || !tut || !beatQuestGuideCache || beatQuestGuideCache.stop || !(Number(quest.ep) > 0)) return null;
  const step = BEAT_QUEST_PLAY_GATE_STEPS.find((x) => !tut.seen.includes(x.id) && (() => { try { return x.when(quest); } catch (_) { return false; } })());
  const kinds = beatQuestRhythmPlayed === false && Array.isArray(quest.kinds) ? quest.kinds : [], notes = BEAT_QUEST_NOTE_STEPS.filter((x) => kinds.includes(x.kind) && !tut.seen.includes(x.id));
  const [first, ...rest] = [step, ...notes].filter(Boolean); if (!first) return null;
  if (BEAT_QUEST_PLAY_GATE.cur) beatQuestPlayGateEnd(true);
  return new Promise((resolve) => { BEAT_QUEST_PLAY_GATE.cur = { step: first, rest, quest, resolve, owner: beatQuestGuideOwner() }; beatQuestPlayGateEmit(); });
};
const BeatQuestPlayGateView = () => {
  const [cur, setCur] = React.useState(BEAT_QUEST_PLAY_GATE.cur);
  const [go, setGo] = React.useState(0); // 「叩いてみて！」を出している回
  React.useEffect(() => {
    const f = (c) => setCur(c); BEAT_QUEST_PLAY_GATE.subs.add(f); setCur(BEAT_QUEST_PLAY_GATE.cur);
    // 演奏を離れたら待ちをほどく(曲は演奏の部品が止める)
    return () => { BEAT_QUEST_PLAY_GATE.subs.delete(f); if (BEAT_QUEST_PLAY_GATE.cur) beatQuestPlayGateEnd(true); };
  }, []);
  React.useEffect(() => { if (!go) return undefined; const t = setTimeout(() => setGo(0), 1300); return () => clearTimeout(t); }, [go]);
  if (typeof ReactDOM === 'undefined' || !ReactDOM.createPortal || typeof document === 'undefined') return null;
  if (!cur && !go) return null;
  const next = (e) => { if (e) { e.stopPropagation(); e.preventDefault(); } if (beatQuestPlayGateEnd()) setGo(Date.now()); };
  const demo = !cur || beatQuestRhythmPlayed !== false ? '' : cur.step.kind || (cur.step.id === 'ep1-notes' ? 'tap' : ''); // 初めての人には、最初の説明にも叩く見本を付ける
  const lines = cur ? (typeof cur.step.lines === 'function' ? cur.step.lines(cur.quest) : cur.step.lines) : [];
  return ReactDOM.createPortal(
    <div data-beat-quest-play-gate={cur ? cur.step.id : 'go'} aria-live="polite" style={{ position: 'fixed', inset: 0, zIndex: 80, pointerEvents: cur ? 'auto' : 'none' }}
      onPointerDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
      <ViewCss>{BEAT_QUEST_COACH_CSS}{BEAT_QUEST_TRAVEL_CSS}</ViewCss>
      {cur ? <BeatQuestGuideSign key={cur.step.id} demo={demo} who={BEAT_QUEST_TUTORIAL_WHO[cur.step.who] || ''} text={lines.join('||')} hint="曲は止まっています" onNext={next} nextProps={{ 'data-beat-quest-play-gate-next': '' }} onStop={() => { setGo(Date.now()); beatQuestPlayGateEnd(true); }} />
        : <b className="mhbq-gate-go" data-beat-quest-play-gate-go>叩いてみて！</b>}
    </div>, beatQuestCoachHost());
};
// ── 案内の1つの部品 ──
//   at … 指す物(無ければ、画面の真ん中の札) / tap … 押す案内(無ければ読む案内) / inline … 画面の中の決まった席へ、そのまま並べる(置き場所を計算しない)
//   onNext … 「次へ ▶」(読む案内と真ん中の札) / onStop … 「案内をやめる」を確かめて、やめた後
const beatQuestGuideWords = (text) => <b>{String(text || '').split('||').map((row, n) => <span key={n} style={{ display: 'block' }}>{row.split('|').map((x, k) => <span key={k} style={{ display: 'inline-block', whiteSpace: 'pre-wrap' }}>{x}</span>)}</span>)}</b>;
const BeatQuestGuideQuit = ({ head = null, low = false, left = -1, onAsk, onStop }) => { // low … 技の場面を止めている間。上の技の名前と成績を隠さないよう、下に出す。left … 横では左下のこの所へ(まん中と右を、説明の紙に空ける)
  const [ask, setAsk] = React.useState(false), set = (v) => { setAsk(v); if (onAsk) onAsk(v); };
  const onHead = !low && !!head && head.width >= 84; // 画面の名前の所へ重ねる時だけ、body に印を付けて名前を隠す(:has で書くと、画面全体の計算をやり直す)
  React.useLayoutEffect(() => { if (!onHead) return undefined; document.body.setAttribute('data-bq-quit-on-head', ''); return () => document.body.removeAttribute('data-bq-quit-on-head'); }, [onHead]);
  return (<>
    <div data-beat-quest-guide="" className="mhbq-coach-quit-seat" style={low ? { top: 'auto', bottom: 'calc(var(--mh-safe-bottom,0px) + 8px)', ...(left >= 0 ? { left, right: 'auto', width: 116 } : {}) } : head && head.width >= 84 ? { left: head.left, right: 'auto', width: head.width, top: head.top + head.height / 2 - 22 } : undefined}>
      <button type="button" className="mhbq-coach-quit" data-beat-quest-guide-quit onClick={() => set(true)}>案内をやめる</button></div>
    {ask ? <ModalSheet title="案内をやめますか？" onClose={() => set(false)} dataProps={{ 'data-beat-quest-guide': 'ask' }} footer={<>
      <ModalSheetButton data-beat-quest-guide-stop onClick={() => { set(false); void beatQuestGuideStop(true); window.dispatchEvent(new Event('mh-beat-quest-guide')); if (onStop) onStop(); }}>やめる</ModalSheetButton>
      <ModalSheetButton kind="go" back onClick={() => set(false)}>案内を続ける</ModalSheetButton>
    </>}><p style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>物語と記録は、そのまま残ります。<br />案内は、ビートクエストの「遊び方」から、また見られます。</p></ModalSheet> : null}
  </>);
};
// 左右の切り欠きの幅。画面だけを回した時は、器が取っている余白がその幅
const beatQuestGuideSides = () => {
  if (typeof document === 'undefined') return [0, 0]; const n = (v) => Math.max(0, Math.min(80, parseFloat(v) || 0));
  if (beatQuestCoachRotated()) { const e = document.querySelector('[data-mh-view-rotation="true"]'), c = e ? getComputedStyle(e) : null; return c ? [n(c.paddingLeft), n(c.paddingRight)] : [0, 0]; }
  const probe = document.createElement('i'); probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;width:0;height:0;padding-left:var(--mh-sa-left,0px);padding-right:var(--mh-sa-right,0px)'; document.body.appendChild(probe);
  const c = getComputedStyle(probe), out = [n(c.paddingLeft), n(c.paddingRight)]; probe.remove(); return out;
};
// 満杯の案内を出している間だけ body に印を付ける(結果の題の折り方を合わせる)。body:has(…) は画面全体の計算し直しを招くので使わない。
const BeatQuestDropNoteMark = ({ value }) => {
  React.useLayoutEffect(() => { document.body.setAttribute('data-bq-drop-note', value); return () => document.body.removeAttribute('data-bq-drop-note'); }, [value]);
  return null;
};
const BeatQuestGuideSign = ({ low = false, demo = '', at = null, tap = false, inline = false, who = '', text = '', hint = '', flash = 0, onNext = null, nextProps = null, onAsk = null, onStop = null, onLater = null, quit: canQuit = true, near }) => {
  const ref = React.useRef(null), [box, setBox] = React.useState(null);
  // 吹き出しの本当の大きさを測ってから置く(字を大きくした端末・長い名前でも、はみ出さない)
  React.useLayoutEffect(() => {
    const el = ref.current; if (!el || !at || inline) return undefined;
    const read = () => setBox((o) => (o && Math.abs(o.w - el.offsetWidth) < 1 && Math.abs(o.h - el.offsetHeight) < 1 ? o : { w: el.offsetWidth, h: el.offsetHeight })); read();
    if (typeof ResizeObserver !== 'function') return undefined;
    const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect();
  }, [text, !!at, inline]);
  const side = React.useMemo(beatQuestGuideSides, [window.innerWidth, window.innerHeight, at && at.turned]);
  const next = onNext ? <PlateButton data-beat-quest-coach-next="" {...nextProps} onClick={onNext}>次へ ▶</PlateButton> : null;
  const wide = beatQuestCoachRotated() ? window.innerHeight > window.innerWidth : window.innerWidth > window.innerHeight;
  const body = <>{who ? <small>{who}</small> : null}{beatQuestGuideWords(text)}{hint ? <p className="hint">{hint}</p> : null}{next}{onLater ? <button type="button" className="mhbq-practice-later" data-bq-practice-later onClick={onLater}>あとで</button> : null}</>;
  if (inline) return <div className="mhbq-coach-bubble read">{body}</div>;
  if (!at) return <div className="mhbq-gate"><div className={`mhbq-coach-bubble mhbq-gate-box${demo ? ` demo${wide ? ' wide' : ''}` : ''}`} role="dialog" aria-label="遊び方">{demo ? <BeatQuestNoteDemo kind={demo} /> : null}{body}</div><BeatQuestGuideQuit onAsk={onAsk} onStop={onStop} /></div>;
  const vh = at.turned ? window.innerWidth : window.innerHeight, vw = at.turned ? window.innerHeight : window.innerWidth, pad = tap ? 4 : 3, seat = at.hd || (at.head && at.head.width >= 84 ? at.head : null), head = at.head ? at.head.top + at.head.height : 0, qx = seat ? seat.left + seat.width / 2 : vw / 2, qy = seat ? seat.top + seat.height / 2 : 26, quit = { l: qx - 60, r: qx + 60, t: qy - 20, b: qy + 20, w: 40 }; // quit … 「案内をやめる」の札。紙を決して重ねない
  const rl = Math.max(1, at.left - pad), rt = Math.max(1, at.top - pad); // 枠は画面の中に収める
  const beforeQuit = !at.capBtn && seat && at.el?.hasAttribute?.('data-bq-drop-capacity-coach') ? quit.l : 0;
  // 満杯の説明を残すときの案内。横画面ボタンで回した後の幅でも、題と終了ボタンの間に置ける寸法を使う。
  const capacity = at.capBtn ? 'below' : beforeQuit ? (vw <= vh ? 'tall' : vw < 540 ? 'short' : vw < 680 ? 'compact' : 'wide') : undefined;
  // 下の段のボタンを指す時は、すぐ上に下向きの矢印、その上に1行の案内(上にあるのは押せない「受け取る」と紙の余白)。
  const cx = at.left + at.width / 2;
  const p = box && at.capBtn ? { bubble: [Math.max(side[0] + 8, Math.min(vw - side[1] - 8 - box.w, cx - box.w / 2)), at.top - 52 - box.h], arrow: [cx - 22, at.top - 43], up: true } : box ? beatQuestGuidePlace({ tap, at: at.at || at, label: at.label, beforeQuit, pad, box, vw, vh, head, keep: low ? [...(at.keep || []), { l: vw > vh ? side[0] : vw / 2 - 62, t: vh - 58, r: vw > vh ? side[0] + 132 : vw / 2 + 62, b: vh, w: 40 }] /* 下に出す「案内をやめる」には、決して重ねない */ : [...(at.keep || []), quit], side, near }) : null;
  return (<>
    <div key={`r${flash}`} className={`mhbq-coach-ring${tap ? flash ? ' again' : '' : ' read'}`} style={{ left: rl, top: rt, width: Math.min(vw - 1, at.left + at.width + pad) - rl, height: Math.min(vh - 1, at.top + at.height + pad) - rt }} />
    {p && p.arrow ? <i className="mhbq-coach-arrow" style={{ left: p.arrow[0], top: p.arrow[1], '--r': p.up ? '0deg' : '180deg' }}>{beatQuestCoachArrow}</i> : null}
    {p && p.line && !low /* 止めた場面では、線が数字や顔を横切るので枠だけ */ ? <i className="mhbq-coach-line" style={{ left: p.line[0] - (p.line[2] ? 0 : 1), top: p.line[1] - (p.line[3] ? 0 : 1), width: p.line[2] || 2, height: p.line[3] || 2 }} /> : null}
    {capacity && capacity !== 'below' ? <BeatQuestDropNoteMark value={capacity} /> : null}
    <div ref={ref} data-beat-quest-guide="" data-bq-drops-wide={at.el?.closest?.('.bqlo')?.getAttribute('data-wide') === '1' ? '' : undefined} data-bq-capacity-note={capacity} className={`mhbq-coach-bubble${tap ? '' : ' read'}`} style={{ maxWidth: at.capBtn ? vw - 16 : capacity && vw > vh ? 148 : tap ? Math.min(300, vw - 16) : vw > vh ? (low ? 330 : 276) : Math.min(350, vw - 24), ...(p ? { left: p.bubble[0], top: p.bubble[1] } : { left: 8, top: 8, visibility: 'hidden' }) }}>{body}</div>
    {canQuit ? <BeatQuestGuideQuit head={at.hd || at.head} low={low} left={low && vw > vh ? side[0] + 8 : -1} onAsk={onAsk} onStop={onStop} /> : null}
  </>);
};
// クエストの画面の一番外側に1つだけ置く(戦い・演奏・地図・結果のどの画面でも、出ている目印を探して指す)。
//   表の前の物から順に、条件に合って目印が出ている最初の1つを出す。
//   縛り(lock)は、指す物が画面に見えていて押せる間だけ。見えない・押せない・演奏中・保存できなかった・ほかの窓が上に出た時は、案内ごと引っ込んで全部押せる。
//   戻る・縦横ボタン・窓の中・「案内をやめる」は、いつも押せる。6回続けて違う所を押したら、その段の縛りを外す(行き止まりにしない)
const BEAT_QUEST_COACH_FREE = '[data-beat-quest-guide],[data-mh-back],.mh-screen-head button,[data-rhythm-orientation-toggle],[data-beat-quest-turn-again]';
const beatQuestCoachArrow = <svg viewBox="0 0 44 40" aria-hidden="true"><path d="M14 3h16v15h11L22 37 3 18h11Z" fill="#ffd23f" stroke="#3a1a0c" strokeWidth="3" strokeLinejoin="round" /></svg>;
const BeatQuestCoach = () => {
  const st = useBeatQuestStore();
  const [tut, setTut] = React.useState(beatQuestTutorialCache);
  const [guide, setGuide] = React.useState(beatQuestGuideCache);
  const [story, setStory] = React.useState(null);
  const [show, setShow] = React.useState(null); // { step, r, text }
  const [flash, setFlash] = React.useState(0);
  const stRef = React.useRef(st), askRef = React.useRef(false), nextRef = React.useRef(null), oneRef = React.useRef(''); stRef.current = st;
  React.useEffect(() => {
    let alive = true;
    const tutLoad = () => { void beatQuestTutorialLoad().then((v) => { if (alive) setTut(v); }); void beatQuestGuideLoad().then((v) => { if (alive) setGuide(v); }); void beatQuestRhythmPlayedLoad(); };
    const load = () => { void beatQuestStoryLoad().then((v) => { if (alive) setStory(v); }); };
    tutLoad(); load(); window.addEventListener('mh-beat-quest-story', load); window.addEventListener('mh-beat-quest-guide', tutLoad);
    return () => { alive = false; window.removeEventListener('mh-beat-quest-story', load); window.removeEventListener('mh-beat-quest-guide', tutLoad); };
  }, []);
  React.useEffect(() => {
    if (!tut || !guide || guide.stop) { setShow(null); return undefined; }
    let cur = null, wrong = 0, loose = '', since = 0, turnKey = '', keyAt = 0; // keyAt … 番が替わった(技の場面が終わった)時刻 / since … 今の案内が出た時刻 / turnKey … 今の番のしるし
    const see = (step) => { if (step.one) oneRef.current = turnKey; [step.id, step.also].filter(Boolean).forEach((id) => { void beatQuestTutorialMark(id); if (!tut.seen.includes(id)) tut.seen.push(id); }); };
    const drop = () => { cur = null; wrong = 0; setShow(null); };
    const put = (step, r, c) => {
      const x = { ownTech: r.el.getAttribute('data-tech-from') !== 'arm', name: r.name, go: r.go, foe: c.b ? c.b.foe.hp : 0 }, own = step.id === 'drops' ? r.el.getAttribute('data-bq-drop-capacity-coach') : '', text = own || (typeof step.t === 'function' ? step.t(x) : step.t);
      // 満杯で「持ち物を減らす」(または「受け取らない」)を押してもらう案内は、横向きではそのボタンを指す。
      // 上の帯に押し込むと字が2行目で切れ、矢印も置けなかった(844×390)。
      const press = !own ? '' : own.includes('「持ち物を減らす」') ? '[data-beat-quest-drop-gear]' : own.startsWith('「受け取らない」') ? '[data-beat-quest-result-skip]' : '';
      const wide = r.turned ? window.innerHeight > window.innerWidth : window.innerWidth > window.innerHeight;
      const btn = press && wide ? r.el.closest('.bqlo')?.querySelector(press) : null;
      if (btn) { const q = beatQuestCoachRectOf(btn); r = { ...r, left: q.left, top: q.top, width: q.width, height: q.height, bottom: q.bottom, right: q.right, at: null, capBtn: true }; }
      // 左右の向きや文字の大きさを変えた時は、紙の中の文の位置も読み直す。
      const lead = step.id === 'drops' && r.el.closest('.bqlo')?.querySelector('.bqlo-paper .lead');
      const label = lead && lead.textContent === text.split('|').join('') ? beatQuestCoachRectOf(lead) : null;
      const key = JSON.stringify([step.id, text, label, r.left, r.top, r.width, r.height, r.turned, r.at && [r.at.left, r.at.top], r.keep, r.head, window.innerWidth, window.innerHeight]);
      setShow((o) => (o && o.key === key ? o : { key, step, r: label ? { ...r, label } : r, text }));
    };
    const tick = () => {
      if (typeof beatQuestPracticeShowing === 'function' && beatQuestPracticeShowing()) { if (cur) drop(); return; }
      if (askRef.current) return; // 「案内をやめますか」の間は、そのまま待つ
      if (document.querySelector('[data-beat-quest-train-intro],[data-beat-quest-turn-lost]')) { if (cur) drop(); return; } // 保存できなかった知らせの間も、縛らない
      const s = stRef.current, b = s.battle, run = b && b.run, done = (story && story.cleared) || [];
      const live = typeof BEAT_QUEST_TURN_LIVE !== 'undefined' ? BEAT_QUEST_TURN_LIVE : null;
      // guide … 第1〜3話を初めて進めている人(もう進めている人・やり直しの人には縛りを出さない)
      const c = { b: b && !(run && run.ended) ? b : null, ep: run && !run.ended ? Number(run.story) || 0 : 0, resultStory: run && run.ended ? Number(run.story) || 0 : 0,
        guide: !!story && !done.includes(3) && (!done.length || tut.seen.includes('b1-go')) && (!run || run.ended || run.firstClear === true), next: done.includes(2) ? 3 : done.includes(1) ? 2 : 0,
        first: !!run && run.firstClear === true && !run.lap && !run.replayPlan,
        boss: !!(run && Array.isArray(run.foes) && run.step === run.foes.length - 1), story, live, hold: BEAT_QUEST_GUIDE_HOLD.id, noGear: beatQuestNoGear(), seen: tut.seen, wup: !!(s.wup && s.wup.n > 0) };
      // 全部見終わったら見回りをやめる(ミハリ 12/13: 演奏中の重さ)
      if (!cur && BEAT_QUEST_TUTORIAL_STEPS.every((x) => tut.seen.includes(x.id))) { clearInterval(id); return; }
      { const k = beatQuestCoachTurnKey(c); if (k !== turnKey || (c.b && !c.hold && document.querySelector('[data-beat-quest-scene],[data-beat-quest-ex-show],[data-bq-plain]'))) { turnKey = k; keyAt = Date.now(); } }
      if (live && live.playing) { if (cur) drop(); return; } // 演奏中は、案内も縛りも出さない(画面を探す処理を演奏に重ねない)
      if (cur) {
        const r = beatQuestTutorialTarget(cur.sel, cur.id, cur.tap, true);
        let on = false; try { on = !!r && !!cur.when(c); } catch (_) { on = false; }
        if (on) { const cue = c.b && !c.hold ? beatQuestCoachCue() : null; if (cue) cue.style.visibility = 'hidden'; /* 案内の後から出た札は消す */ put(cur, r, c); return; }
        if (cur.tap && !cur.lock) see(cur); // 縛らない「押す」案内は、ほかの事をして目印が消えたら終わり
        drop();
      }
      for (const step of BEAT_QUEST_TUTORIAL_STEPS) {
        if (tut.seen.includes(step.id) || (step.one && turnKey && oneRef.current === turnKey)) continue;
        let ok = false; try { ok = step.when(c); } catch (_) { ok = false; }
        if (!ok) continue;
        const r = beatQuestTutorialTarget(step.sel, step.id, step.tap, true); if (!r) continue;
        if (c.b && !c.hold) { const cue = beatQuestCoachCue(); if (!step.lock && (cue || Date.now() - keyAt < 450)) return; if (cue) cue.style.visibility = 'hidden'; } // 番が替わってすぐは、札がこれから出る
        if (loose !== step.id) loose = '';
        cur = step; since = Date.now(); put(step, r, c); return;
      }
    };
    const next = () => { if (!cur) return; see(cur); drop(); tick(); }; nextRef.current = next;
    let id = 0;
    id = setInterval(tick, 200); tick();
    // 指した物を押したら次へ。それ以外は、縛る案内なら止めて指す所をもう一度光らせ、読む案内なら「次へ」と同じ
    const onPress = (e) => {
      if ((typeof beatQuestPracticeShowing === 'function' && beatQuestPracticeShowing()) || !cur || askRef.current || !e.target || !e.target.closest || e.target.closest('[data-beat-quest-guide]')) return;
      const t = e.target, click = e.type === 'click', r = beatQuestTutorialTarget(cur.sel, cur.id, cur.tap);
      if (!r || t.closest(BEAT_QUEST_COACH_FREE) || (t.closest('[role="dialog"]') && !r.dlg)) return;
      const halt = () => { e.stopPropagation(); if (click) e.preventDefault(); };
      if (cur.read) { halt(); if (click && Date.now() - since > 400) next(); return; } // 前の所を続けて押した勢いで、読む前に消さない
      if (r.el.contains(t)) { if (click) { if (!cur.later) see(cur); drop(); } return; }
      if (!cur.lock || r.el.disabled || loose === cur.id) return;
      halt(); if (!click) return;
      if (++wrong >= 6) loose = cur.id; else setFlash((n) => n + 1);
    };
    document.addEventListener('pointerdown', onPress, true); document.addEventListener('click', onPress, true);
    return () => { clearInterval(id); nextRef.current = null; document.removeEventListener('pointerdown', onPress, true); document.removeEventListener('click', onPress, true); };
  }, [tut, story, guide]);
  if (!show) return null;
  const { step, r, text } = show, sign = { text, tap: !!step.tap, onNext: step.read ? () => nextRef.current && nextRef.current() : null, onAsk: (v) => { askRef.current = v; }, onStop: () => setShow(null) };
  // 結果の経験値に限り、その欄の隣の席に置く
  const expSeat = step.id === 'ep1-exp' && document.querySelector('[data-beat-quest-result-exp-coach]');
  if (expSeat && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal) return <>{ReactDOM.createPortal(<div data-beat-quest-coach={step.id} data-beat-quest-guide="" aria-live="polite"><BeatQuestGuideSign inline {...sign} /></div>, expSeat)}{ReactDOM.createPortal(<div style={{ position: 'fixed', inset: 0, zIndex: 80, pointerEvents: 'none' }}><BeatQuestGuideQuit head={r.head} onAsk={sign.onAsk} onStop={sign.onStop} /></div>, beatQuestCoachHost())}</>;
  // 同じ「戦利品を1つ選ぶ」が紙と吹き出しに重なる時だけ、吹き出しの文を残す。
  // 満杯などで文が違えば両方出す。案内を閉じたら、紙の文は元の位置にそのまま戻る。
  const node = (
    <div data-beat-quest-coach={step.id} data-hold={step.hold} aria-live="polite" style={{ position: 'fixed', inset: 0, zIndex: r.dlg && typeof MODAL_Z === 'object' ? MODAL_Z.dialog : 80, pointerEvents: 'none' }}>
      {r.dlg ? <ViewCss>{BEAT_QUEST_COACH_CSS}</ViewCss> : null}
      {r.label ? <style>{'[data-beat-quest-run-result] .bqlo-paper .lead{visibility:hidden}'}</style> : null}
      <BeatQuestGuideSign key={step.id} at={r} low={!!step.hold} near={step.near} flash={flash} {...sign} />
    </div>
  );
  // 窓の中を指すときは、窓と同じ出し先へ後から出す(同じ重なりの段で後に足した物が手前になる)
  return (r.dlg || r.turned) && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal && typeof rotationAwarePortalTarget === 'function' ? ReactDOM.createPortal(node, rotationAwarePortalTarget() || document.body) : node;
};
// 「やってみる」の案内。ここでは装備・出発・報酬の処理は呼ばない。画面の本物のボタンと、その結果の記録だけを見る。
// 保存するのは従来の seen 内の印だけ。途中の手順は保存せず、閉じた時は「遊び方」から安全にやり直せる。
const BQ_PRACTICE = { flow: null, owner: null, visited: false, lastPage: null, active: false };
const beatQuestPracticeShowing = () => !!(BQ_PRACTICE.active || (BQ_PRACTICE.flow?.manual && BQ_PRACTICE.flow.stage!=='fight' && !document.querySelector('[data-beat-quest-howto]')));
const beatQuestPracticeGear = (s, story) => {
  if (!s?.party?.members || !story?.cleared?.includes(1) || beatQuestNoGear()) return null;
  const team = beatQuestFieldParty(s.party, s.starter).members, gc = BEAT_QUEST_GEAR_BAG.get(), layout = beatQuestStoryEquipRead(s.storyEquipRaw, gc);
  if (!layout.ok) return null;
  const rows = layout.record.members, used = new Set(Object.values(rows).flatMap(r => [r.armor,...r.acc]).filter(Boolean));
  // 別の仲間から奪わない。すでに装備している物も外さない。相性・系列の判定は装備画面と同じ。
  for (const m of team) {
    const key = beatQuestMemberKey(m), row = rows[key] || { armor: null, acc: [null,null,null] };
    for (const it of gc.gear.items) {
      if (used.has(it.uid)) continue;
      const kind = beatQuestStoryEquipKind(it), at = kind === 'armor' ? 'armor' : row.acc.findIndex(u => !u);
      if ((at === 'armor' ? row.armor : at < 0) || !beatQuestStoryEquipChange(layout,gc,key,at,it.uid).ok) continue;
      return { key, uid: it.uid, slot: at === 'armor' ? at : 'acc'+at, name: m.name || beatQuestMonName(m.sp) };
    }
  }
  if (!beatQuestArmsOn(s) || !s.armOk) return null;
  const wield = s.armWield || {}, worn = new Set(Object.values(wield).flat()), open = beatQuestArmSlotsAt(beatQuestArmReach(story));
  for (const m of team) {
    const key = beatQuestMemberKey(m);
    for (let at=0; at<open; at++) {
      if (wield[key]?.[at]) continue;
      const w = s.arms.items.find(w => !worn.has(w.uid) && beatQuestArmCanUse(m.sp,w) && !beatQuestUqClash(wield,s.arms,key,at,w.uid) && beatQuestArmTwinAt(wield,s.arms,key,m.sp,at,w.uid)<0);
      if (w) return { key, uid:w.uid, slot:'arm'+at, name:m.name || beatQuestMonName(m.sp) };
    }
  }
  return null;
};
// 選ぶ画面に並んだ順(総合力の上がる順)で、だれも付けていない最初の物。案内だけが弱い物をすすめない
const beatQuestPracticeBest = (s, p) => {
  const layout = beatQuestStoryEquipRead(s.storyEquipRaw, BEAT_QUEST_GEAR_BAG.get()), used = new Set([...Object.values(layout.ok ? layout.record.members : {}).flatMap(r => [r.armor,...r.acc]), ...Object.values(s.armWield || {}).flat()].filter(Boolean));
  const free = [...document.querySelectorAll('[data-bq-practice-uid]')].filter(e => !e.disabled && !e.classList.contains('no') && !used.has(e.dataset.bqPracticeUid)), b = free.find(e => e.querySelector('.rec')) || free[0];
  return b ? b.dataset.bqPracticeUid : p.uid;
};
const beatQuestPracticeTrain = (s, story) => !!story?.cleared?.includes(2) && s.armOk && s.farmOk && !s.trainDaily?.unreadable &&
  (beatQuestTrainDailyLeft(s.trainDaily)>0 || (beatQuestLapOn(s) && s.farm?.ticket>0));
const beatQuestPracticeNum = (s,key) => {
  for (const [m,v] of beatQuestHubStats(s,beatQuestEquipOf(s,true))) if (beatQuestMemberKey(m) === key) return v;
  return null;
};
const beatQuestPracticeWorn = (s,p) => {
  if (p.slot.startsWith('arm') && p.slot !== 'armor') return s.armWield?.[p.key]?.[+p.slot.slice(3)] === p.uid;
  const row = beatQuestStoryEquipRead(s.storyEquipRaw,BEAT_QUEST_GEAR_BAG.get()).record?.members[p.key];
  return (p.slot==='armor' ? row?.armor : row?.acc[+p.slot.slice(3)]) === p.uid;
};
const beatQuestPracticeStart = (kind) => { if (!BQ_PRACTICE.owner) return false; return BQ_PRACTICE.owner(kind); };
// 指す物が一覧の中で隠れている時、その一覧だけを縦に送る(画面全体は動かさない)
const beatQuestPracticeReveal = (el) => {
  let box = el.parentElement; while (box && box !== document.body && !(box.scrollHeight > box.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
  if (!box || box === document.body) return;
  const a = beatQuestCoachRectOf(el), b = beatQuestCoachRectOf(box), up = a.top - (b.top + 6), down = a.bottom - (b.bottom - 6);
  if (up < 0) box.scrollTop += up; else if (down > 0) box.scrollTop += Math.min(down, up);
};
// ステータスの練習。技も経験値もゲーム側と同じ候補から選ぶ。ここからは保存・購入・付け外しを呼ばない。
const beatQuestPracticeStatusPlans = (s, story, kind) => {
  if (!story?.cleared?.includes(3) || !s?.starter || !s.party?.members?.length || s.battle) return [];
  const party=beatQuestFieldParty(s.party,s.starter), members=party.members;
  if (kind==='share') {
    if (!s.farmOk || !s.farm?.exp || beatQuestStarterLocked(s.starter)) return [];
    return members.flatMap(m=>{const key=beatQuestMemberKey(m), p=beatQuestSharedPlan(s.party,s.farm,key,members);
      return p && p.max>p.lv ? [{key,name:m.name||beatQuestMonName(m.sp),lv:p.lv}] : [];});
  }
  const equip=beatQuestEquipOf(s,true);
  if (!equip.arms || !s.armOk) return [];
  return members.flatMap((m,i)=>{
    const key=beatQuestMemberKey(m), set=beatQuestArmTechSet(party,equip,i);
    // free … 武器の技も外して4つを選べる形。その時は、付ける技が最後の番と入れ替わる(画面の「入れ替える」と同じ決まりで計算する)
    const free=set.list.some(t=>t.armRole); // armRole … 4つから自由に選べる武器の技の印
    if (!set.rest.length || (free ? set.list.length<BEAT_QUEST_TECH_MAX : !set.room || set.own.length!==set.room)) return [];
    // 本番の「入れ替える」が1回で本当に入れ替える組だけ。威力の高い物から見て、わざわざ弱い技をすすめない。
    for (const incoming of [...set.rest].sort((a,b)=>(b.power||0)-(a.power||0))) {
      const picked=beatQuestArmTechPick(set,party.techs?.[key],incoming.id,free); if(!picked) continue;
      const after=beatQuestArmTechSet({...party,techs:{...party.techs,[key]:picked}},equip,i);
      const out=set.list.filter(t=>!after.list.some(x=>x.id===t.id));
      if(out.length===1 && (free || out[0].from!=='arm') && after.list.length===set.list.length && after.list.some(t=>t.id===incoming.id))
        return [{key,name:m.name||beatQuestMonName(m.sp),out:out[0].id,into:incoming.id}];
    }
    return [];
  });
};
const beatQuestPracticeStatusStep = (s,f,step) => {
  const k=f.kind, p=f.p, q=x=>document.querySelector(x), attr=(n,v)=>'['+n+'='+JSON.stringify(v)+']';
  const status='[data-beat-quest-status]', share='[data-beat-quest-gear="share"]', tech='[data-beat-quest-tech-sheet="arms"]';
  const back=part=>part+' .mh-screen-head > button[aria-label]', d=(id,sel,text,move,read=false)=>step(k+'-'+id,sel,text,move,read);
  if(f.stage==='map-return') return d('return','[data-rhythm-hub-story]','物語の地図に|戻ろう。','done');
  if(f.stage==='status-return') return d('return',back(status),'入口に|戻ろう。',f.origin==='map'?'map-return':'done');
  if(f.stage==='open') {
    if(q(status)) f.stage='member';
    else if(q('[data-beat-quest-map]')) return d('hub',back('[data-beat-quest-map]'),'入口に戻って、|ステータスを開こう。','open');
    else return d('open','[data-rhythm-hub-status]:enabled',k==='share'?'ステータスで|共有経験値を使おう。':'ステータスで|戦いの技を替えよう。','member');
  }
  const who=attr('data-bq-status-member',p.key);
  if(f.stage==='member'){
    if(!q(status)) return null;
    if(q(who+'[aria-pressed="true"]')) f.stage='place';
    else return d('member',who,p.name+'を|選ぼう。','place');
  }
  if(k==='share'){
    if(f.stage==='place') return d('place',status+' [data-beat-quest-share-open]:enabled','共有経験値の|「振る」を押そう。','amount');
    if(!q(share) || q('[data-beat-quest-grow]')) return null;
    const me=beatQuestFieldParty(s.party,s.starter).members.find(m=>beatQuestMemberKey(m)===p.key);
    if(!me || !q(attr('data-beat-quest-share-to',p.key)+'[aria-pressed="true"]')) return null;
    const level=beatQuestLevelOf(me.exp,me.aw).lv;
    if(level>p.lv) return d('result',back(share),p.name+'||Lv.'+p.lv+' → '+level,'status-return');
    const commit='[data-beat-quest-share-go]:enabled', confirm='[data-beat-quest-share-yes]:enabled';
    // 「振る」を押した後は、保存と Lv アップの場面が終わるまで案内を出さない(暗転に枠が残る)。窓が閉じて Lv が変わらない時だけ戻る
    if(f.stage==='paid'){ if(q('[data-beat-quest-share-sure]') || Date.now()-f.paidAt<2500) return null; f.stage='spend'; }
    if(q('[data-beat-quest-share-sure]')) return d('confirm',confirm,'共有経験値 '+q(share).dataset.bqShareCost+' を使います。||振った分は戻せません。','paid');
    // Lv+1 はもともと選ばれている。次も選べる時だけ「＋」を教え、加算を強制しない。
    if(f.stage==='amount' && q('[data-beat-quest-share-up]:enabled')) return d('amount','[data-beat-quest-share-up]:enabled','＋で Lv を選べます。||このままなら「次へ」。','spend',true);
    return d('spend',commit,'使う共有経験値は '+q(share).dataset.bqShareCost+'。||よければ確認へ。','confirm');
  }
  if(f.stage==='place') return d('place',status+' [data-beat-quest-status-tech]','戦いで使う技の|付け替えを開こう。','out');
  if(f.stage==='close') return d('return','[data-bq-adventure-sheet="tech"] .mh-msheet-ft button','並びを確かめたら、|閉じよう。','status-return');
  if(!q(tech)) return null;
  const row=id=>tech+' '+attr('data-beat-quest-tech-row',id);
  const info=id=>tech+' '+attr('data-beat-quest-tech-info',id);
  const from=q(row(p.out)), into=q(row(p.into));
  if(!from || !into) return null;
  const name=e=>e.querySelector('.nm>b')?.textContent?.trim()||'';
  if(into.dataset.used==='1' && from.dataset.used==='0'){
    f.stage='lineup';
    // 並びは番号入りの本物の一覧を指す。長い名前を何個も吹き出しに詰めない。
    return d('result',tech+' .bqts-l > .cnt:first-child','次の戦いの|技の順番です。||同じ手順で|元に戻せます。','close',true);
  }
  if(f.stage==='out') {
    if(from.getAttribute('aria-pressed')==='true') f.stage='into';
    else return d('out',row(p.out),'外れる技「'+name(from)+'」を|確かめよう。','into');
  }
  if(f.stage==='into' && into.getAttribute('aria-pressed')!=='true') return d('into',row(p.into),'代わりに「'+name(into)+'」を|選ぼう。','apply');
  if(q(info(p.into)) && into.dataset.used==='0') return d('apply',info(p.into)+' [data-beat-quest-tech-toggle]:enabled','「'+name(from)+'」を外し、||「'+name(into)+'」を付けます。','wait');
  return null;
};
// 装備・育てるの練習は、実際の画面の候補と結果を読むだけ。仮の武器もかけらも作らない。
const beatQuestPracticeSkills = (s,key) => {
  const party=beatQuestFieldParty(s.party,s.starter), i=party.members.findIndex(m=>beatQuestMemberKey(m)===key);
  if(i<0) return [];
  const v=beatQuestArmTechSet(party,beatQuestEquipOf(s,true),i);
  return [...new Set([...v.list,...v.rest].filter(t=>t.from==='arm'||t.armRole).map(t=>t.name).filter(Boolean))];
};
const beatQuestPracticeNewSkills = (before,after) => after.filter(n=>!before.includes(n));
const beatQuestPracticeWeaponText = (before,after,at=0) => {
  const added=beatQuestPracticeNewSkills(before,after), lost=before.some(n=>!after.includes(n));
  if(!added.length) return '武器を装備しました。';
  const lead=lost?'武器の技を変更':('選べる技 ＋'+added.length);
  return lead+(added.length>1?'　'+(at+1)+'/'+added.length:'')+'||'+added[at];
};
const beatQuestPracticeWorkshopPlans = (s,story,k) => {
  if(!s?.starter || !s.party?.members?.length || s.battle || !s.armOk || !beatQuestArmsOn(s) || beatQuestNoGear()) return [];
  const all=s.arms.items, worn=new Set(Object.values(s.armWield||{}).flat().filter(Boolean));
  if(k==='upgrade'){
    if(!s.farmOk || !beatQuestFarmOpen(story,'plus')) return [];
    const order=Object.keys(BEAT_QUEST_ARM_GROW.rarity);
    return all.filter(w=>w.plus<beatQuestArmPlusMax(w) && beatQuestShardTotal(s)>=beatQuestWeaponForgeCost(w.plus))
      .sort((a,b)=>Number(worn.has(b.uid))-Number(worn.has(a.uid)) || order.indexOf(b.rarity)-order.indexOf(a.rarity) || b.dup-a.dup || b.plus-a.plus || a.uid.localeCompare(b.uid)).map(w=>({uid:w.uid}));
  }
  if(all.length<2 || !story?.cleared?.includes(1)) return [];
  const team=beatQuestFieldParty(s.party,s.starter).members, slots=beatQuestArmSlotsAt(beatQuestArmReach(story)), gear=beatQuestEquipOf(s,true);
  const rows=beatQuestForceRows(s,gear), oldTeam=beatQuestForceTotal(rows), options=[];
  for(const m of team){
    const key=beatQuestMemberKey(m), oldOne=rows.find(r=>r.key===key)?.v||0, mine=s.armWield?.[key]||[];
    const usable=all.filter(w=>beatQuestArmCanUse(m.sp,w));
    for(const at of Array.from({length:slots},(_,i)=>i).sort((a,b)=>Number(!!mine[a])-Number(!!mine[b]))){
      const good=usable.filter(w=>w.uid!==mine[at] && !beatQuestUqClash(s.armWield,s.arms,key,at,w.uid) && beatQuestArmTwinAt(s.armWield,s.arms,key,m.sp,at,w.uid)<0);
      // 装備画面と同じ総合力の順。他の仲間の物、本人か隊が弱くなる組はすすめない。
      let best=null;
      for(const w of good){
        const r=beatQuestForceRows(s,{...gear,armWield:beatQuestArmEquip(s.armWield,s.arms,key,at,w.uid)}), one=r.find(x=>x.key===key)?.v||0,total=beatQuestForceTotal(r);
        if(total<=oldTeam)continue;
        if(!best || total>best.total || (total===best.total && one>best.one))best={key,uid:w.uid,slot:'arm'+at,previous:mine[at]||'',name:m.name||beatQuestMonName(m.sp),total,one};
      }
      if(best && !worn.has(best.uid) && best.one>=oldOne){options.push(best);break;}
    }
  }
  return options.sort((a,b)=>Number(!!a.previous)-Number(!!b.previous));
};
const beatQuestPracticeWorkshopStep = (s,f,step) => {
  const k=f.kind,p=f.p,q=x=>document.querySelector(x), a=(n,v)=>'['+n+'='+JSON.stringify(v)+']';
  const board='[data-beat-quest-gear="board"]', grow='[data-beat-quest-gear="arms"]', map='[data-beat-quest-map]', back=root=>root+' .mh-screen-head > button[aria-label]';
  const d=(id,sel,t,move,read=false)=>step(k+'-'+id,sel,t,move,read);
  if(f.stage==='map-return') return d('return','[data-rhythm-hub-story]','物語の地図に戻ろう。','done');
  if(f.stage==='board-return') return d('return',back(board),'もとの画面に戻ろう。',f.origin==='map'&&f.viaHub?'map-return':'done');
  if(f.stage==='open'){
    if(q(board)) f.stage=k==='weapon'?'member':'grow';
    else if(q(map)&&!q('[data-beat-quest-map-gear]')){f.viaHub=true;return d('hub',back(map),'入口から装備を開こう。','open');}
    else {const enter='[data-rhythm-hub-gear]:enabled,[data-beat-quest-map-gear]', label=q(enter)?.innerText?.trim()||'装備';return d('open',enter,(q(map)?'装備':label)+'を開こう。',k==='weapon'?'member':'grow');}
  }
  if(k==='weapon'){
    if(!q(board) || q('[data-beat-quest-force-band]')) return null;
    const member=a('data-bq-practice-member',p.key), slot='button'+a('data-beat-quest-board-slot',p.slot), item=a('data-bq-practice-uid',p.uid), pick=!!q(board+'[data-pick="1"]');
    if(f.stage==='member'){if(q(member+'[aria-pressed="true"]'))f.stage='slot';else return d('member',member,p.name+'を選ぼう。','slot');}
    if(f.stage==='slot'&&!pick){
      if(p.previous && q(slot+'[aria-pressed="true"]'))f.stage='change';
      else return d('slot',slot,'武器を付ける枠を選ぼう。',p.previous?'change':'item');
    }
    if(f.stage==='change'&&!pick) return d('change',a('data-beat-quest-board-look',p.slot)+' [data-beat-quest-board-change]','「替える」を押そう。','item');
    if(f.stage==='slot'||f.stage==='change')f.stage='item';
    if(f.stage==='item'){
      if(!pick || !q(item) || !q(item+' .rec'))return null;
      if(!q(item+'[aria-pressed="true"]')) return d('item',item,'この武器を選ぼう。','equip');
      f.stage='equip';
    }
    if(f.stage==='equip'){
      if(!pick || !q(item+'[aria-pressed="true"] .rec'))return null;
      f.skills=beatQuestPracticeSkills(s,p.key);
      return d('equip','[data-beat-quest-arm-go]:enabled','この武器を装備します。||同じ枠から元に戻せます。','worn');
    }
    if(f.stage==='worn'){
      if(pick){if(q(board+' [role="alert"]'))f.stage='equip';return null;}
      if(!beatQuestPracticeWorn(s,p))return null;
      const after=beatQuestPracticeSkills(s,p.key), at=f.skillAt||0, more=beatQuestPracticeNewSkills(f.skills||[],after).length>at+1;
      return d(at?'name'+(at+1)+'-result':'result',slot,beatQuestPracticeWeaponText(f.skills||[],after,at),more?'more-skills':f.local?'done':'board-return',true);
    }
  } else {
    if(f.stage==='grow'){
      if(!q(grow))return d('grow','[data-beat-quest-farm-open]:enabled','「育てる」を開こう。','choose');
      f.stage='choose';
    }
    if(!q(grow)){const kind='[data-beat-quest-gc-kind="weapon"]';return q(kind)?d('kind',kind,'育てる物は「武器」。','choose'):null;}
    const item=a('data-beat-quest-farm-arm',p.uid), w=s.arms.items.find(x=>x.uid===p.uid), stage=a('data-beat-quest-farm-stage',p.uid), row='[data-beat-quest-farm-row="plus"]';
    if(!w || !s.farmOk || !s.armOk)return null;
    if(f.stage==='choose'){
      if(!q(stage)){return d('choose',item,'強化する武器を選ぼう。','cost');}
      f.stage='cost';
    }
    if(!q(stage))return null;
    if(f.stage==='cost'||f.stage==='pay'){
      const btn='[data-beat-quest-farm-plus]:enabled', note=row+' .nt';
      if(!q(btn))return null;
      const cost=beatQuestWeaponForgeCost(w.plus);
      if(f.stage==='cost')return d('cost',note,'かけらを'+cost+'個使います。||使った分は戻せません。','pay',true);
      f.before={plus:w.plus,atk:Math.round((beatQuestArmAtkUp(w)-1)*100),shard:beatQuestShardTotal(s),n:s.forge?.n||0};
      return d('pay',btn,'かけら'+cost+'個で強化します。||よければ1回押そう。','wait');
    }
    if(f.stage==='wait'){
      const b=f.before, r=s.forge;
      if(!b || r?.uid!==p.uid || !(r.n>b.n) || !['ok','fail'].includes(r.result) || !q(a('data-beat-quest-farm-result',r.result)) || (q('.bql-fig img.work') || q('[data-beat-quest-force-band]'))){
        if(q(grow+' [role="alert"]'))f.stage='cost';return null;
      }
      const nowShards=beatQuestShardTotal(s), next=f.local?'done':'grow-return';
      if(r.result==='fail'){
        if(!f.showCost)return d('result','[data-beat-quest-farm-result="fail"]','失敗しました。||かけらだけ減りました。',nowShards!==b.shard?'show-cost':next,true);
        return d('shards-result',grow+' [data-beat-quest-gear-shard]','かけら '+b.shard+' → '+nowShards,next,true);
      }
      const atk=Math.round((beatQuestArmAtkUp(w)-1)*100), diff=(b.atk!==atk?'攻撃 ＋'+b.atk+'% → ＋'+atk+'%':'強化 ＋'+b.plus+' → ＋'+w.plus);
      const shards=nowShards!==b.shard?'||かけら '+b.shard+' → '+nowShards:'';
      return d('result',stage+' .bql-tx .at',diff+shards,f.local?'done':'grow-return',true);
    }
    if(f.stage==='grow-return'){
      const button=q(back(grow)), label=button?.getAttribute('aria-label')||button?.textContent?.trim()||'戻る';
      return d('return',back(grow),'「'+label+'」を押そう。','board-return');
    }
  }
  return null;
};
// 再戦と週替わりは、戦う直前だけ。途中の記録を読み取るだけで、消す・書き換える・代わりに戦う処理は呼ばない。
const beatQuestPracticeTripKind = k => k==='lap' || k==='weekly';
const beatQuestPracticeTripRaw = async key => {
  if(beatQuestSlotStale()) throw Error('記録を開き直してください');
  const raw=await beatQuestStoredRaw(key);return raw==null?null:JSON.parse(raw);
};
const beatQuestPracticeTripResume = async story => {
  try {
    const raw=await beatQuestPracticeTripRaw(BEAT_QUEST_RESUME_KEY);
    // 済んだ話の印だけならよい。戦利品の受け取り・続き・読めない形はまだ案内しない。
    return raw==null || (raw.v===1 && raw.at==='done' && story?.cleared.includes(raw.no) && (raw.drop===undefined || Array.isArray(raw.drop)&&!raw.drop.length) && !!beatQuestResumeNormalize(raw));
  } catch (_) { return false; }
};
// 同じ週に、別の窓で終えた記録も「まだ遊んでいない」としない。点や記録の送信・変更は行わない。
const beatQuestPracticeTripWeeklyClear = async week => {
  try {
    const raw=await beatQuestPracticeTripRaw(BEAT_QUEST_BEST_KEY);
    if (raw!=null && (typeof raw!=='object' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.week) || raw.week>week))return false;
    const best=beatQuestNormalizeBest(raw,week);
    return !best.plays && !best.wins && !best.best;
  } catch (_) {return false;}
};
const beatQuestPracticeTripPlan = (s,story,kind,clear,selected=0) => {
  if (!clear || !s?.storyOk || s.entryRead!=='ready' || s.reset || s.tavernPending || s.battle || !s.starter || !story?.cleared?.length) return null;
  if (kind==='lap') {
    if (!beatQuestLapOn(s) || !s.armOk || !s.farmOk) return null;
    const nos=selected?[selected]:[...story.cleared].sort((a,b)=>b-a);
    for(const no of nos) {
      if (!story.cleared.includes(no)) continue;
      const at=beatQuestStoryAt(no); if(at && beatQuestStoryBossOf(no)) return {no,ch:at.ch.chapter};
    }
    return null;
  }
  if (kind==='weekly' && !beatQuestTrialForm() && story.cleared.includes(10)) {
    const week=beatQuestWeekKey(), best=beatQuestNormalizeBest(s.best,week), boss=beatQuestTurnWeeklyBoss(week);
    // すでに今週を終えた記録には案内を出さない。先の週の記録を今週の済んだ印にも使わない。
    if (!best.plays && !best.wins && !best.best && boss && beatQuestSongOf(boss)) return {week,boss:boss.id};
  }
  return null;
};
// 押した開始ボタンの本来の処理が呼ぶ。案内を通った場合だけ、押した後・戦う直前にも記録を確かめる。
const beatQuestPracticeTripMayStart = async (kind,no=0) => {
  const p=BQ_PRACTICE.tripAction;
  if(!p || p.kind!==kind || (kind==='lap' && p.no!==no))return {ok:true,action:null}; // 通常操作は以前どおり
  if(p.checking || p.left || p.slot!==BEAT_QUEST_SLOT)return {ok:false,action:null,busy:p.checking};
  p.checking=true;
  let ok=false;
  try {
    const story=await beatQuestPracticeTripRaw(BEAT_QUEST_STORY_KEY).then(v=>v==null?null:beatQuestStoryNormalize(v)).catch(()=>null);
    if(!story || !await beatQuestPracticeTripResume(story) || kind==='weekly'&&!await beatQuestPracticeTripWeeklyClear(p.week))return {ok:false,action:null};
    const now=beatQuestPracticeTripPlan(BEAT_QUEST_STORE.get(),story,kind,true,no);
    ok=!!now && !p.left && p.slot===BEAT_QUEST_SLOT && !beatQuestSlotStale() && BQ_PRACTICE.tripAction===p &&
      (kind==='lap'?now.no===p.no:now.week===p.week&&now.boss===p.boss);
    return {ok,action:ok?p:null};
  } finally {if(!ok){p.checking=false;if(p.left&&BQ_PRACTICE.tripAction===p)BQ_PRACTICE.tripAction=null;}} // 拒否しても同じ画面のボタンは次も照合する
};
const beatQuestPracticeTripOutcome = (gate,ok) => {
  const p=gate.action;
  if(!p || BQ_PRACTICE.tripAction!==p)return;
  p.checking=false;
  if(ok){BQ_PRACTICE.tripAction=null;void beatQuestTutorialMark('did-'+p.kind);}
  else if(p.left)BQ_PRACTICE.tripAction=null;
};
const beatQuestPracticeTripActionView = () => {
  const p=BQ_PRACTICE.tripAction;if(!p)return;
  const here=document.querySelector(p.kind==='lap'?'[data-beat-quest-lap="'+p.no+'"]':'[data-beat-quest-boss][data-bq-practice-week]');
  // 同じ画面にいる間は拒否した案内の照合をそっと残す。一時的な再描画で消さない。
  if(here){p.absent=0;return;}
  if((p.absent=(p.absent||0)+1)>=3){p.left=true;if(!p.checking)BQ_PRACTICE.tripAction=null;}
};
const beatQuestPracticeTripStep = (f,step) => {
  const q=x=>document.querySelector(x), tx=x=>q(x)?.textContent?.trim()||'';
  const map='[data-beat-quest-map]', lap='[data-beat-quest-lap="'+f.p.no+'"]', weekly='[data-beat-quest-boss][data-bq-practice-week="'+f.p.week+'"][data-bq-practice-boss-id="'+f.p.boss+'"]';
  if (f.kind==='lap') {
    if (q(lap)) {
      if (['open','spot','lap-open'].includes(f.stage)) f.stage='lap-foe';
      if(f.stage==='lap-foe') {
        const name=tx(lap+' .sc .nm b'); if(!name)return null;
        return step('lap-foe',lap+' .sc .nm b',name+'と|もう一度戦えます。','lap-rewards',true);
      }
      if(f.stage==='lap-rewards') {
        const reward=tx(lap+' .rt .dr .d'); if(!reward)return null;
        return step('lap-rewards',lap+' .rt .dr',reward+'などが|手に入ります。','lap-start',true);
      }
      if(f.stage==='lap-start') return step('lap-start',lap+' [data-beat-quest-lap-go]:not(:disabled)','戦いたい時に|始めよう。','done');
      return null;
    }
    if(f.stage==='open' && !q(map)) return step('lap-map','[data-rhythm-hub-story],[data-beat-quest-story-open]','クリアした話に|もう一度行こう。','spot');
    if(f.stage==='open')f.stage='spot';
    if(f.stage==='spot' || f.stage==='lap-open'){
      if(!q(map))return null;
      if(!q(map+'[data-beat-quest-map-chapter="'+f.p.ch+'"]')) return step('lap-chapter','[data-beat-quest-map-ch="'+f.p.ch+'"]','クリアした話の章を|選ぼう。','spot');
      // 道の札を押すと周回の画面が開く。すでに選んだ話なら下のボタンで開く。
      const spot='[data-beat-quest-story-ep="'+f.p.no+'"][data-open="1"][data-done="1"]';
      if(q(spot+'[aria-pressed="true"]') && q('[data-beat-quest-lap-open]'))return step('lap-open','[data-beat-quest-lap-open]','クエストバトルを|開こう。','lap-foe');
      f.stage='spot';return step('lap-spot',spot,'クリアした話を|選ぼう。','lap-foe');
    }
    return null;
  }
  if (q(weekly)) {
    if(f.stage==='open'||f.stage==='weekly-open')f.stage='weekly-foe';
    if(f.stage==='weekly-foe') {
      const name=tx(weekly+' [data-bq-practice-boss-name]'), song=tx(weekly+' [data-bq-practice-boss-song]');
      if(!name||!song)return null;
      return step('weekly-foe',weekly+' .tag',name+'||曲：'+song,'weekly-rewards',true);
    }
    if(f.stage==='weekly-rewards') {
      const day=tx(weekly+' [data-bq-practice-boss-day]'), reward=tx(weekly+' [data-beat-quest-boss-gain] small'); if(!day||!reward)return null;
      return step('weekly-rewards',weekly+' [data-beat-quest-boss-what]',day+'||倒すと：'+reward,'weekly-rank',true);
    }
    if(f.stage==='weekly-party') return step('weekly-party','[data-beat-quest-party]','戦う隊を|確認しよう。','weekly-tech',true);
    if(f.stage==='weekly-tech') return step('weekly-tech','[data-beat-quest-techs-open]','技もここで|確認できます。','weekly-start',true);
    if(f.stage==='weekly-rank') return step('weekly-rank',weekly+' [data-bq-practice-boss-rank]','順位は|ダメージで競います。','weekly-party',true);
    if(f.stage==='weekly-start') return step('weekly-start','[data-beat-quest-start]:not(:disabled)','準備ができたら|戦おう。','done');
    return null;
  }
  if(f.stage==='open' && q(map)) return step('weekly-hub',map+' .mh-screen-head > button[aria-label]','入口に戻ろう。','weekly-open');
  if(f.stage==='open'||f.stage==='weekly-open')return step('weekly-open','[data-rhythm-hub-quest],[data-rhythm-hub-boss]','今週のボスを|開こう。','weekly-foe');
  return null;
};
const beatQuestPracticePage = () => document.querySelector('[data-rhythm-hub]') ? 'hub' : document.querySelector('[data-beat-quest-map]') ? 'map' : '';
const BeatQuestPracticeCoach = () => {
  const [show,setShow] = React.useState(null), view = React.useRef(null);
  React.useEffect(() => {
    let alive=true, story=null, lastS=null, lastGc=null, lastStory=null, plan=null, timer=0, prev='', ask=false;
    const readStory=()=>{ void beatQuestStoryLoad().then(v=>{ if(alive){story=v;tick();} }); };
    const cache = s => { const gc=BEAT_QUEST_GEAR_BAG.get(); if (s!==lastS || gc!==lastGc || story!==lastStory) {lastS=s;lastStory=story;lastGc=gc;plan=beatQuestPracticeGear(s,story);} return plan; };
    let cacheState=null, cacheStory=null, choices={}, tripClear=false, tripChecked=0, tripChecking=false, tripState=null, tripStory=null, tripWeek=null, tripWeekClear=false;
    const checkTrip=(s)=>{
      if (tripState!==s || tripStory!==story) {tripState=s;tripStory=story;tripClear=false;tripWeekClear=false;tripChecked=0;}
      if(tripChecking || Date.now()-tripChecked<1000 || !story || s.battle || !s.storyOk) return;
      tripChecking=true;const ss=s, ps=story, w=beatQuestWeekKey();void Promise.all([beatQuestPracticeTripResume(ps),beatQuestPracticeTripWeeklyClear(w)]).then(([ok,wOk])=>{if(alive && ss===tripState && ps===tripStory){tripClear=ok;tripWeek=w;tripWeekClear=wOk;tripChecked=Date.now();}}).finally(()=>{tripChecking=false;});
    };
    const plans=(s,k)=>{if(s!==cacheState||story!==cacheStory){cacheState=s;cacheStory=story;choices={};} return choices[k] || (choices[k]=['weapon','upgrade'].includes(k)?beatQuestPracticeWorkshopPlans(s,story,k):beatQuestPracticeStatusPlans(s,story,k));};
    const tripReady=k=>tripClear && (k!=='weekly'||tripWeek===beatQuestWeekKey()&&tripWeekClear);
    const pick=(s,k)=>{const options=plans(s,k), key=document.querySelector('[data-bq-status-member][aria-pressed="true"]')?.dataset.bqStatusMember;return options.find(x=>x.key===key)||options[0];};
    const hide=()=>{ if (prev){prev='';setShow(null);} BQ_PRACTICE.active=false; view.current=null; };
    const end=(done=false)=>{
      const f=BQ_PRACTICE.flow; if (f) void beatQuestTutorialMark((done?'did-':'later-')+f.kind);
      BQ_PRACTICE.flow=null; BQ_PRACTICE.visited=true; hide();
    };
    const start=(kind,manual=true)=>{
      const s=BEAT_QUEST_STORE.get(), page=beatQuestPracticePage(), trip=beatQuestPracticeTripKind(kind), here=trip && (page==='map'||page==='hub');
      const selected=kind==='lap'?Number(document.querySelector('[data-beat-quest-story-ep][data-done][aria-pressed="true"]')?.dataset.beatQuestStoryEp)||0:0;
      const p=trip ? beatQuestPracticeTripPlan(s,story,kind,tripReady(kind) && tripState===s && tripStory===story,selected) : kind==='gear' ? cache(s) : kind==='train' ? null : pick(s,kind);
      if (!page || (trip && !here) || s.battle || !story || (kind==='train' ? !beatQuestPracticeTrain(s,story) : !p)) return false;
      BQ_PRACTICE.flow={kind,stage:'open',origin:page,p:p?{...p}:null, manual};
      if (manual) void beatQuestTutorialMark('later-'+kind);
      tick(); return true;
    };
    const get=(s,f)=>{
      const q=x=>document.querySelector(x), val=x=>JSON.stringify(x), step=(stage,sel,text,move='',read=false)=>({stage,sel,text,move,read});
      if (beatQuestPracticeTripKind(f.kind)) return beatQuestPracticeTripStep(f,step);
      if (f.kind==='weapon' || f.kind==='upgrade') return beatQuestPracticeWorkshopStep(s,f,step);
      if (f.kind==='share' || f.kind==='tech') return beatQuestPracticeStatusStep(s,f,step);
      if (f.kind==='gear') {
        const p=f.p, gear=q('[data-beat-quest-gear="board"],[data-beat-quest-gear="loadout"]'), back='[data-beat-quest-gear] .mh-screen-head > button[aria-label]';
        if (f.stage==='map-return') return step('gear-return','[data-rhythm-hub-story]','装備が終わりました。||地図に戻ろう。','done');
        if (f.stage==='open') {
          if (f.manual && q('[data-beat-quest-map]') && !q('[data-beat-quest-map-gear]')) {
            f.viaHub=true;return step('gear-hub','[data-beat-quest-map] .mh-screen-head > button[aria-label]','入口に戻って|装備を開こう。','open');
          }
          if(gear) f.stage='member'; else return step('gear-open','[data-rhythm-hub-intro-equip],[data-rhythm-hub-gear]:not(:disabled),[data-beat-quest-map-gear]','装備を開いて、|戦利品を付けよう。','member');
        }
        if (!gear) return null;
        if (f.stage==='member' && q('[data-bq-practice-member='+val(p.key)+'][aria-pressed="true"]')) f.stage='slot'; // もう選ばれている時は、押し直させない
        if (f.stage==='member') return step('gear-member','[data-bq-practice-member='+val(p.key)+']',p.name+'を|選ぼう。','slot');
        if (f.stage==='slot') return step('gear-slot','button[data-beat-quest-board-empty][data-beat-quest-board-slot='+val(p.slot)+'],button.empty[data-beat-quest-gear-slot='+val(p.slot)+']','空いている枠を|押そう。','item');
        if (f.stage==='item' && !f.best && q('[data-bq-practice-uid]')) { f.best=true; p.uid=beatQuestPracticeBest(s,p); }
        if (f.stage==='item') return step('gear-item','[data-bq-practice-uid='+val(p.uid)+']','この戦利品を|選ぼう。','equip');
        if (f.stage==='equip') {
          if (beatQuestPracticeWorn(s,p) && f.before) f.stage='result';
          else return step('gear-equip','[data-beat-quest-arm-go]:not(:disabled),[data-beat-quest-story-equip-apply]:not(:disabled)','「装備する」を|押そう。','applied');
        }
        if (f.stage==='result') {
          const a=beatQuestPracticeNum(s,p.key), b=f.before;
          if (!a || !b) return null;
          // 変わった数字だけを見せる。武器は数字ではなく、使える技が増える
          const up=[['攻撃','atk'],['ライフ','hp']].filter(([,k])=>a[k]!==b[k]).map(([n,k])=>n+' '+b[k].toLocaleString()+' → '+a[k].toLocaleString());
          return step('gear-result',back,up.length?up.join('||'):p.slot!=='armor'&&p.slot.startsWith('arm')?beatQuestPracticeWeaponText(f.skills||[],beatQuestPracticeSkills(s,p.key)):'装備できました。',f.viaHub?'map-return':'done');
        }
      } else {
        if (f.stage==='open') {
          if (q('[data-beat-quest-map]')) f.stage='place';
          else return step('train-open','[data-rhythm-hub-story]','物語の地図で|修行してみよう。','place');
        }
        if (f.stage==='place') return step('train-place','[data-beat-quest-train][data-open="1"]','開いている修行の場を|選ぼう。','level');
        if (f.stage==='level') return step('train-level','[data-beat-quest-train-options] .mhbq-train-level','戦う相手の Lv を|選ぼう。||このままでも|始められます。','depart',true);
        if (f.stage==='depart') {
          const left=beatQuestTrainDailyLeft(s.trainDaily), lvl=q('.mhbq-train-level .lv')?.textContent || '';
          return step('train-depart','[data-beat-quest-map]:has([data-beat-quest-train-card]) [data-beat-quest-map-go]:not(:disabled)',(left ? '今日の修行を1回使います。' : '修行チケットを1枚使います。')+'||'+lvl+'の相手と|戦おう。','fight');
        }
        // 出発していない・保存に失敗した時は出発の案内に戻す。演奏中は枠も操作の制限も出さない。
        if (f.stage==='fight') {
          const run=s.battle?.run;
          if (run?.train && !run.ended) { f.started=true;return null; }
          if (run?.train && run.ended && q('[data-beat-quest-close]')) {
            const m=beatQuestFieldParty(s.party,s.starter).members.find(x=>beatQuestMemberKey(x)===f.member);
            const exp=m ? Math.max(0,m.exp-f.exp) : null;
            if (exp===null) return null;
            return step('train-result','[data-beat-quest-close]','経験値 ＋'+exp+'　Lv.'+f.lv+(beatQuestLevelOf(m.exp,m.aw).lv!==f.lv ? ' → '+beatQuestLevelOf(m.exp,m.aw).lv : '')+'||地図に戻ろう。',f.origin==='hub'?'hub':'done');
          }
          if (!run && q('[data-beat-quest-train-card]') && !f.started && Date.now()-f.at>1800) f.stage='depart';
        }
        if (f.stage==='hub') return step('train-return','[data-beat-quest-map] .mh-screen-head > button[aria-label]','修行が終わりました。||入口に戻ろう。','done');
      }
      return null;
    };
    const tick=()=>{
      if (!alive || ask) return;
      beatQuestPracticeTripActionView();
      const g=beatQuestGuideCache,t=beatQuestTutorialCache,s=BEAT_QUEST_STORE.get();
      if (!g || !t || g.stop || !story) { if(g?.stop) BQ_PRACTICE.flow=null;hide();return; }
      // 練習中でない通常戦には案内を持ち込まない。演奏中も画面の要素を探さない。
      if (s.battle && !s.battle.run?.train) { if(BQ_PRACTICE.flow) end(); else hide(); return; }
      if (typeof BEAT_QUEST_TURN_LIVE!=='undefined' && BEAT_QUEST_TURN_LIVE.playing) {hide();return;}
      checkTrip(s);
      const page=beatQuestPracticePage();
      if (page && BQ_PRACTICE.lastPage!==page) {BQ_PRACTICE.visited=false; BQ_PRACTICE.lastPage=page;}
      if (document.querySelector('[data-beat-quest-slots],[data-beat-quest-slot-stale],[data-beat-quest-howto],[data-rhythm-hub-intro],[data-beat-quest-train-intro],[data-bq-ch1-unlock],[data-beat-quest-opening],[data-beat-quest-starter],[data-beat-quest-look],[data-beat-quest-gift-wear-window]')) {hide();return;}
      let f=BQ_PRACTICE.flow;
      const advanced=story.cleared.includes(3);
      // タクトの「装備工房へ」から直接開いた時もここから始める。古い記録では入口でまとめて勧めない。
      if (!f && !s.battle && !BQ_PRACTICE.visited && !t.seen.includes('later-gear') && !t.seen.includes('did-gear') && document.querySelector('[data-beat-quest-gear="board"],[data-quest-equip-mode="adventure"]') && cache(s)) {
        f=BQ_PRACTICE.flow={kind:'gear',stage:'member',origin:BQ_PRACTICE.lastPage || 'hub',p:{...cache(s)},manual:false};
      }
      if (!f && page && !BQ_PRACTICE.visited && !s.battle) {
        const unseen=k=>!['later-','did-'].some(pre=>t.seen.includes(pre+k));
        const gear=!advanced && unseen('gear') && cache(s) && document.querySelector('[data-rhythm-hub-gear]:not(:disabled),[data-beat-quest-map-gear],[data-rhythm-hub-intro-equip]');
        const train=unseen('train') && beatQuestPracticeTrain(s,story) && page==='map' && document.querySelector('[data-beat-quest-train][data-open]');
        // 地図で第2・3話の出発をすでに教えている間は割り込まない。修行解放の直後と、遊び方からの再開は別。
        const inMapLesson=page==='map' && t.seen.includes('b1-go') && !story.cleared.includes(3) && !t.seen.includes(story.cleared.includes(2)?'next3-go':'next2-go');
        const kind=page==='map' && train && (!advanced || document.querySelector('[data-beat-quest-train-card]')) && (!inMapLesson || BQ_PRACTICE.unlockedTrain) ? 'train' : gear && !inMapLesson ? 'gear' : '';
        if (kind==='train') BQ_PRACTICE.unlockedTrain=false;
        if (kind) f=BQ_PRACTICE.flow={kind,stage:'open',origin:page,p:kind==='gear'?{...cache(s)}:null,manual:false};
      }
      if (!f && !s.battle && story.cleared.includes(3)) {
        // すでに遊んでいる人には入口で並べない。次にステータスを開いた時に1つだけ。
        // 遊んでいる間に初めて使えるようになった場合は、入口に戻った時に案内する。
        const status=document.querySelector('[data-beat-quest-status]');
        if(page==='hub') BQ_PRACTICE.statusOffered=false;
        if(status || page==='hub' || page==='map'){
          const available=['share','tech'].filter(k=>!t.seen.includes('later-'+k)&&!t.seen.includes('did-'+k)&&plans(s,k).length);
          const last=BQ_PRACTICE.available;
          if(last) for(const k of available) if(!last.includes(k)) (BQ_PRACTICE.fresh || (BQ_PRACTICE.fresh=new Set())).add(k);
          BQ_PRACTICE.available=available;
          const k=available.find(k=>status ? !BQ_PRACTICE.statusOffered : page==='hub' && !BQ_PRACTICE.visited && BQ_PRACTICE.fresh?.has(k));
          if(k){BQ_PRACTICE.statusOffered=true;BQ_PRACTICE.fresh?.delete(k);
            f=BQ_PRACTICE.flow={kind:k,stage:status?'member':'open',origin:status?'hub':page,p:{...pick(s,k)},manual:false};}
        }
      }
      if (!f && !s.battle && story.cleared.includes(1)) {
        const board=document.querySelector('[data-beat-quest-gear="board"][data-pick="0"]'), grow=document.querySelector('[data-beat-quest-gear="arms"]');
        if(page==='hub'||page==='map') BQ_PRACTICE.workshopOffered=false;
        if(board||grow||page){
          const available=['weapon','upgrade'].filter(k=>!t.seen.includes('later-'+k)&&!t.seen.includes('did-'+k)&&plans(s,k).length);
          const last=BQ_PRACTICE.workshopAvailable;
          if(last)for(const k of available)if(!last.includes(k))(BQ_PRACTICE.workshopFresh||(BQ_PRACTICE.workshopFresh=new Set())).add(k);
          BQ_PRACTICE.workshopAvailable=available;
          const k=available.find(k=>!BQ_PRACTICE.workshopOffered && (k==='weapon'&&board || k==='upgrade'&&grow || page==='hub'&&!BQ_PRACTICE.visited&&BQ_PRACTICE.workshopFresh?.has(k)));
          if(k){ BQ_PRACTICE.workshopOffered=true;BQ_PRACTICE.workshopFresh?.delete(k);
            f=BQ_PRACTICE.flow={kind:k,stage:board?'member':grow?'choose':'open',origin:page||'hub',local:!!(board||grow),p:{...pick(s,k)},manual:false};
          }
        }
      }
      // 昔から遊ぶ人には入口で押し付けない。その場所を実際に開いた時に1つだけ。
      if (!f && !s.battle && tripClear && tripState===s && tripStory===story && story.cleared.includes(3)) {
        const available=['lap','weekly'].filter(k=>!t.seen.includes('did-'+k)&&!t.seen.includes('later-'+k)&&beatQuestPracticeTripPlan(s,story,k,tripReady(k)));
        const previous=BQ_PRACTICE.tripAvailable;
        if(previous) for(const k of available) if(!previous.includes(k))(BQ_PRACTICE.tripFresh||(BQ_PRACTICE.tripFresh=new Set())).add(k);
        BQ_PRACTICE.tripAvailable=available;
        const n=Number(document.querySelector('[data-beat-quest-lap]')?.dataset.beatQuestLap)||0;
        const dest=n?'lap':document.querySelector('[data-beat-quest-boss][data-bq-practice-week]')?'weekly':'';
        const k=dest?available.includes(dest)&&dest:page==='hub'&&!BQ_PRACTICE.visited&&available.find(x=>BQ_PRACTICE.tripFresh?.has(x));
        const p=k?beatQuestPracticeTripPlan(s,story,k,true,n):null;
        if(p){BQ_PRACTICE.tripFresh?.delete(k);f=BQ_PRACTICE.flow={kind:k,stage:'open',origin:page||'hub',p,manual:false};}
      }
      if (!f) {hide();return;}
      if (beatQuestPracticeTripKind(f.kind)) {
        if (document.querySelector('[data-beat-quest-cut],[data-beat-quest-cut-hold],[data-event-story],[data-beat-quest-resume]')) {end();return;}
        if(!tripReady(f.kind) || tripState!==s || tripStory!==story){if(tripChecked && !tripChecking)end();else hide();return;}
        const p=beatQuestPracticeTripPlan(s,story,f.kind,true,f.p.no||0);
        if(!p || (f.kind==='weekly' && (p.week!==f.p.week || p.boss!==f.p.boss))){end();return;}
      }
      if (f.kind==='gear' && f.stage==='open' && !f.manual && page && page!==f.origin) {end();return;}
      // 戻る・ほかの場所へ行く操作は常に自由。途中で離れたら「遊び方」に戻す。
      if (page && ((f.kind==='gear' && !['open','member','map-return'].includes(f.stage)) ||
        (f.kind==='train' && f.stage==='fight' && f.started && !s.battle))) {end();return;}
      if (f.kind==='train' && !['fight','hub'].includes(f.stage) && !beatQuestPracticeTrain(s,story)) {end();return;}
      if (f.kind==='gear' && f.stage==='open' && !cache(s)) {end();return;}
      const step=get(s,f); if (!step) {hide();return;}
      // 地図は画面の内側でも、道自身の左右で切れる。ボタンの中心が本当に押せる位置まで、道だけを送る。
      const pin=['train-place','lap-spot','lap-chapter'].includes(step.stage) ? document.querySelector(step.sel) : null, road=pin?.closest('.road-view,[data-beat-quest-map-chapters]');
      if (road) {
        const a=beatQuestCoachRectOf(pin), b=beatQuestCoachRectOf(road);
        if (a.left < b.left+2 || a.right > b.right-2) road.scrollLeft+=(a.left+a.width/2)-(b.left+b.width/2);
        // 道の移動アニメが止まるまでは古い位置に枠を残さない。回転後も新しい中心が落ち着いてから光らせる。
        if(step.stage==='lap-spot'||step.stage==='lap-chapter'){
          const r=pin.getBoundingClientRect(), pos=[r.left,r.top,r.width,r.height].map(Math.round).join(',');
          if(f.tripPin!==pos){f.tripPin=pos;f.tripPinStable=0;hide();return;}
          if((f.tripPinStable=(f.tripPinStable||0)+1)<2){hide();return;}
        }
      }
      let r=beatQuestTutorialTarget(step.sel,step.stage,!step.read,true);
      if (!r && !f.scroll?.includes(step.stage) && (f.manual || !['gear-open','train-open','train-place'].includes(step.stage))) {
        const el=document.querySelector(step.sel); if (el && !el.disabled && el.getClientRects().length) { f.scroll=[...(f.scroll||[]),step.stage];beatQuestPracticeReveal(el);r=beatQuestTutorialTarget(step.sel,step.stage,!step.read,true); }
      }
      if (r && !step.read) {
        const rect=r.el.getBoundingClientRect(), x=rect.left+rect.width/2, y=rect.top+rect.height/2;
        if (x<0 || x>=window.innerWidth || y<0 || y>=window.innerHeight || !r.el.contains(document.elementFromPoint(x,y))) r=null;
      }
      if (!r) {hide();return;}
      const move=()=>{
        if(BQ_PRACTICE.flow!==f) return;
        if(!f.manual){f.manual=true;void beatQuestTutorialMark('later-'+f.kind);}
        if(step.move==='done') {
          const trip=beatQuestPracticeTripKind(f.kind);
          if(trip) BQ_PRACTICE.tripAction={kind:f.kind,...f.p,slot:BEAT_QUEST_SLOT};
          end(!trip); // 開始の案内の済んだ印は、実際のボタンで記録を確かめた後だけ
        }
        else if(step.move==='show-cost')f.showCost=true;
        else if(step.move==='more-skills')f.skillAt=(f.skillAt||0)+1;
        else if(step.move==='applied'){f.before=beatQuestPracticeNum(BEAT_QUEST_STORE.get(),f.p.key);if(/^arm\d/.test(f.p.slot))f.skills=beatQuestPracticeSkills(s,f.p.key);}
        else if(step.move==='fight'){const m=beatQuestFieldParty(s.party,s.starter).members[0];if(!m){end();return;}Object.assign(f,{stage:'fight',at:Date.now(),member:beatQuestMemberKey(m),exp:m.exp,lv:beatQuestLevelOf(m.exp,m.aw).lv});}
        else {f.stage=step.move;if(step.move==='paid')f.paidAt=Date.now();}
        hide(); queueMicrotask(tick);
      };
      view.current={el:r.el,move,read:step.read}; BQ_PRACTICE.active=true;
      const sig=[step.stage,step.text,r.left,r.top,r.width,r.height,r.turned,window.innerWidth,window.innerHeight].join('|');
      if(prev!==sig){prev=sig;setShow({step,r,move,ask:v=>{ask=v;},later:()=>end(),stop:()=>end()});}
    };
    const click=e=>{
      const f=BQ_PRACTICE.flow;
      // 案内途中でも本人が開始を押したら、実ボタンに渡す前に印を置く。古い週・途中記録なら2回目以降も同じ画面では止める。
      const pending=BQ_PRACTICE.tripAction;
      if(pending && e.target.closest?.('[data-mh-back],.mh-screen-head > button[aria-label]') && !e.target.closest?.('[data-rhythm-orientation-toggle]')) {
        pending.left=true;if(!pending.checking)BQ_PRACTICE.tripAction=null;
      }
      if(f && beatQuestPracticeTripKind(f.kind) && e.target.closest?.(f.kind==='lap'?'[data-beat-quest-lap="'+f.p.no+'"] [data-beat-quest-lap-go]':'[data-beat-quest-start]')) {
        BQ_PRACTICE.tripAction={kind:f.kind,...f.p,slot:BEAT_QUEST_SLOT};
        const st=BEAT_QUEST_STORE.get(), now=beatQuestPracticeTripPlan(st,story,f.kind,tripReady(f.kind)&&tripState===st&&tripStory===story,f.p.no||0);
        if(!now || f.kind==='weekly'&&(now.week!==f.p.week||now.boss!==f.p.boss)) {e.preventDefault();e.stopPropagation();}
        end();return;
      }
      if(f && ['share','tech'].includes(f.kind) && !e.target.closest?.('[data-beat-quest-guide],[data-rhythm-orientation-toggle]')){
        if(f.kind==='share' && e.target.closest?.('[data-beat-quest-share-up]') && f.stage==='amount') f.stage='spend';
        // 自分でほかの仲間・技を選んだ時や、途中で離れた時も普通の操作を止めない。
        const b=e.target.closest?.('button'), leave=b?.matches('[data-mh-back],.mh-screen-head > button[aria-label],.mh-msheet-ft button,[data-bq-status-member],[data-beat-quest-share-to],[data-beat-quest-tech-row],.who button,[data-beat-quest-tech-toggle]') || e.target.matches?.('[role="dialog"]');
        if(leave && !(view.current && !view.current.read && view.current.el.contains(e.target))){end();return;}
      }
      if(f && (f.kind==='weapon'||f.kind==='upgrade'||beatQuestPracticeTripKind(f.kind)) && !e.target.closest?.('[data-beat-quest-guide],[data-bq-practice-step],[data-rhythm-orientation-toggle]')){
        const other=e.target.closest?.('button');
        if(other && !(view.current && !view.current.read && view.current.el.contains(e.target))){end();return;}
      }
      if(!view.current || ask) return; const {el,read,move}=view.current;
      if (!read && el.contains(e.target) && !el.disabled) move();
      else if (!BQ_PRACTICE.flow?.manual && !read && e.target.closest?.('button') && !e.target.closest('[data-beat-quest-guide],[data-rhythm-orientation-toggle],[data-beat-quest-howto-open]')) end();
      else if (BQ_PRACTICE.flow?.kind==='gear' && e.target.closest?.('[data-bq-practice-member],[data-beat-quest-board-slot],[data-beat-quest-gear-slot],[data-bq-practice-uid],[data-beat-quest-board-back]') && !el.contains(e.target)) end();
      else if (e.target.closest?.('[data-mh-back],.mh-screen-head > button[aria-label]') && !e.target.closest('[data-beat-quest-guide]')) end();
    };
    BQ_PRACTICE.owner=start;
    void Promise.all([beatQuestGuideLoad(),beatQuestTutorialLoad()]).then(()=>{if(alive)readStory();});
    timer=setInterval(tick,250); document.addEventListener('click',click,true);window.addEventListener('mh-beat-quest-story',readStory);
    return ()=>{alive=false;clearInterval(timer);document.removeEventListener('click',click,true);window.removeEventListener('mh-beat-quest-story',readStory);if(BQ_PRACTICE.owner===start) BQ_PRACTICE.owner=null;BQ_PRACTICE.active=false;};
  },[]);
  if (!show) return null;
  const {step,r}=show;
  // 共有の確かめは標準の窓。前からある案内の portal は同じ段だと後から出た暗幕の下に入る。
  // 押せる対象がその窓の中のときだけ一段上げる。押す操作は「あとで」以外すべて元の窓へ通す。
  const shareConfirm=step.stage==='share-confirm' && r.el.closest('[data-beat-quest-share-sure]');
  return ReactDOM.createPortal(<div data-bq-practice-step={step.stage} aria-live="polite" style={{position:'fixed',inset:0,zIndex:shareConfirm?MODAL_Z.dialog+1:r.dlg?MODAL_Z.dialog:80,pointerEvents:'none'}}>
    <ViewCss>{BEAT_QUEST_COACH_CSS}</ViewCss>
    <BeatQuestGuideSign key={step.stage} at={r} tap={!step.read} text={step.text} onNext={step.read?show.move:null} quit={false /* やめるのは「あとで」。頭のボタンに重なる札は出さない */} onLater={/-(result|return)$/.test(step.stage)?null:show.later} onAsk={show.ask} onStop={show.stop} />
  </div>,beatQuestCoachHost());
};

const BEAT_QUEST_COACH_CSS = `
@media (orientation:landscape){:is([data-bq-practice-step="share-confirm"],[data-bq-practice-step^="weapon-"],[data-bq-practice-step^="upgrade-"],[data-bq-practice-step^="lap-"],[data-bq-practice-step^="weekly-"]) .mhbq-coach-arrow{display:none}}/* 横は窓の文に矢印が重なるので、光る枠だけ */
.mhbq-practice-later{align-self:flex-end;min-height:44px;min-width:54px;border:0;background:none;color:#ffe4a0;font:inherit;font-weight:800;text-decoration:underline;pointer-events:auto}.mhbq-coach-bubble.read:has(.mhbq-practice-later){flex-wrap:wrap}.mhbq-coach-bubble.read:has(.mhbq-practice-later)>b{flex:1 1 100%}
.mhbq-coach-ring{position:fixed;border-radius:12px;border:3px solid #ffd23f;box-shadow:0 0 0 1.5px #3a1a0c}
.mhbq-coach-ring::after{content:"";position:absolute;inset:-3px;border-radius:12px;box-shadow:0 0 0 3px #fff3b0,0 0 18px 6px #ffcf3a;animation:mhbqCoachPulse 1.2s ease-in-out infinite}
.mhbq-coach-ring.again{animation:mhbqCoachAgain .5s ease-out}
.mhbq-coach-ring.read{border:2px solid #fff3b0;box-shadow:0 0 0 1px #3a1a0c}.mhbq-coach-ring.read::after{content:none}
.mhbq-coach-arrow{position:fixed;width:44px;height:40px;rotate:var(--r,0deg);animation:mhbqCoachArrow .8s ease-in-out infinite alternate}.mhbq-coach-arrow svg{display:block;width:44px;height:40px}
.mhbq-coach-line{position:fixed;background:#fff3b0;box-shadow:0 0 0 1px #3a1a0c}
.mhbq-coach-quit-seat{position:fixed;left:0;right:0;top:calc(var(--mh-safe-top,0px) + 4px);display:flex;justify-content:center;pointer-events:none}
.mhbq-coach-quit{pointer-events:auto;position:relative;isolation:isolate;width:auto;min-width:min(112px,100%);min-height:44px;padding:0 7px;border:0;border-radius:0;background:none;color:#fff2d3;font:800 12px/1.2 inherit;font-family:inherit;white-space:nowrap}
.mhbq-coach-quit::before{content:"";position:absolute;z-index:-1;inset:5px 0;border:1px solid transparent;border-image:url(images/ui/beat-quest-battle/battle-btn.png) 24 fill/9px stretch} /* 縦横ボタンと同じ木の札。押せる広さは 44px のまま */
@media (max-width:350px){.mhbq-coach-quit{padding:0 3px;font-size:13px}} /* 頭に札が3つ並ぶ小さい画面でも、名前の所に収める */
.mhbq-coach-quit:active::before{filter:brightness(.8)}
/* 話の結果は題の右隣に「案内をやめる」の席を空ける。狭い時は「クリア!」の前で折る */
body[data-bq-quit-on-head] .bqr-head [data-beat-quest-result-title]{margin-right:124px}
[data-beat-quest-coach="drops"] .mhbq-coach-quit{max-width:100%;min-width:0;width:100%;white-space:normal;line-height:1.15;font-size:13px;font-weight:800;text-wrap:balance;padding-inline:2px}
/* 狭い縦では副題の右、横では上の空きに入る形。下の操作ボタンや「もう手に入れた物」を覆わない。 */
[data-beat-quest-coach="drops"] .mhbq-coach-bubble[data-bq-capacity-note]:not(.read){padding:1px 4px;min-height:23px}
[data-beat-quest-coach="drops"] [data-bq-capacity-note] b{font-size:13px;line-height:1.15;-webkit-text-size-adjust:100%;text-size-adjust:100%}
[data-beat-quest-coach="drops"] [data-bq-capacity-note="tall"] b{font-size:12px}
body:is([data-bq-drop-note="short"],[data-bq-drop-note="compact"]) .bqr-head [data-beat-quest-result-title]{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body[data-bq-drop-note="short"] .bqr-head [data-beat-quest-result-title]{flex-direction:column;align-items:flex-start;gap:0}
body[data-bq-drop-note="short"] .bqr-head [data-beat-quest-result-title]>b{font-size:18px}
[data-beat-quest-coach="drops"] .mhbq-coach-bubble[data-bq-drops-wide]:not([data-bq-capacity-note]) b{font-size:13px;line-height:1.15;-webkit-text-size-adjust:100%;text-size-adjust:100%}
body[data-bq-quit-on-head] .bqr-head [data-beat-quest-result-title]>b{word-break:keep-all;overflow-wrap:break-word}
body[data-bq-quit-on-head] :is(.mhbq,.mhbq-map,.mhqg) .mh-screen-head h2{visibility:hidden} /* 札のうしろに画面の名前がのぞかない */
.mhbq-coach-bubble{position:fixed;box-sizing:border-box;width:max-content;display:flex;flex-direction:column;gap:2px;padding:8px 12px;border-radius:14px;border:2px solid #fde047;background:#1e1a36;color:#fff;box-shadow:0 4px 0 #0e0a20;animation:mhbqCoachIn .25s ease-out both}
.mhbq-coach-bubble small{font-size:11px;font-weight:900;color:#fde047}
.mhbq-coach-bubble b{font-size:15px;font-weight:900;line-height:1.4;text-wrap:balance}
/* 見比べを開いた間だけ、装備枠を教える札と影を隠す。案内の進め方・既読は変えない。 */
body:has([data-beat-quest-story-equip-compare],[data-beat-quest-weapon-window]) [data-beat-quest-coach="gear-slots"]{visibility:hidden}
@keyframes mhbqCoachPulse{0%,100%{opacity:.25}50%{opacity:1}}
@keyframes mhbqCoachAgain{0%{scale:1}35%{scale:1.05}100%{scale:1}}
@keyframes mhbqCoachArrow{to{transform:translateY(-8px)}}
.mhbq-coach-bubble:not(.read):not(.mhbq-gate-box){min-height:40px;justify-content:center;padding:4px 12px}
.mhbq-coach-bubble.read{pointer-events:auto;flex-direction:row;align-items:center;justify-content:space-between;gap:10px}.mhbq-coach-bubble.read .mhg-plate{flex:none;width:auto;min-height:44px;padding:0 14px;font-size:15px;white-space:nowrap}
/* 研究所横窓では結果の説明と「次へ」を並べても、2行のまま読める余白を取る。 */
[data-bq-practice-step="upgrade-result"] .mhbq-coach-bubble.read{gap:4px;padding-inline:8px}
[data-bq-practice-step="upgrade-result"] .mhbq-coach-bubble.read>b{flex:0 1 auto;text-wrap:wrap}
[data-bq-practice-step="upgrade-result"] .mhbq-coach-bubble.read .mhg-plate{min-width:60px;width:68px;padding-inline:2px;font-size:14px}

@keyframes mhbqCoachIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.mhbq-gate{position:absolute;inset:0;display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center;padding:16px}
.mhbq-gate .mhbq-gate-box{position:relative;width:min(320px,100%);gap:6px;padding:14px 16px}
.mhbq-gate .mhbq-coach-quit-seat{position:static;width:min(320px,100%)}
.mhbq-gate-box .hint{margin:2px 0 4px;font-size:11px;font-weight:700;color:#a5b4fc}
.mhbq-gate-go{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);font-size:34px;font-weight:900;color:#fde047;text-shadow:0 3px 0 #0e0a20,0 0 18px rgba(253,224,71,.6);white-space:nowrap;animation:mhbqGateGo 1.3s ease-out both}
@keyframes mhbqGateGo{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.08)}70%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-62%) scale(1)}}
.mhbq-gate-box.demo.wide{width:min(520px,100%);display:grid;grid-template-columns:200px minmax(0,1fr);column-gap:14px;align-items:center}.mhbq-gate-box.demo.wide .bqnd{grid-row:1/span 4}
.bqnd{position:relative;height:158px;overflow:hidden;background:linear-gradient(#12142a,#1c2146);box-shadow:inset 0 0 0 2px #3a1a0c;--t:2.2s;--c:57px;--x:0px;--y:112px}
.bqnd .ln{position:absolute;left:0;right:0;top:110px;height:4px;background:#d9b3ff;box-shadow:0 0 10px 2px #a86bff}.bqnd .ln.up{top:52px;background:#ffb3b3;box-shadow:0 0 10px 2px #ff5a5a}
.bqnd .win{position:absolute;inset:0 0 auto;height:122px;overflow:hidden}.bqnd .nt{position:absolute;left:calc(50% - 60px);top:0;animation:bqndFall var(--t) linear infinite}
.bqnd .fg{position:absolute;left:calc(50% - 20px);top:calc(var(--y) + 2px);width:42px;height:50px;animation:bqndTap var(--t) linear infinite}
.bqnd .hit{position:absolute;left:calc(50% - 46px);top:calc(var(--y) - 14px);width:92px;height:28px;border-radius:50%;border:3px solid #fff3b0;opacity:0;animation:bqndHit var(--t) linear infinite}
.bqnd[data-bq-note-demo=sky]{--c:53px;--y:54px}.bqnd[data-bq-note-demo=flick]{--c:70px}.bqnd[data-bq-note-demo=flick] .fg{animation-name:bqndFlick}
.bqnd:is([data-bq-note-demo=hold],[data-bq-note-demo=slide]){--t:3.2s;--c:67px}.bqnd:is([data-bq-note-demo=hold],[data-bq-note-demo=slide]) .nt{animation-name:bqndLong}.bqnd[data-bq-note-demo=hold] .fg{animation-name:bqndHold}
.bqnd[data-bq-note-demo=slide] .fg{animation-name:bqndSlide}.bqnd:is([data-bq-note-demo=hold],[data-bq-note-demo=slide]) .hit{animation-name:bqndHitLong}.bqnd[data-bq-note-demo=slide] .hit{animation-name:bqndHitSlide}
@keyframes bqndFall{0%{transform:translateY(-94px)}45%,100%{transform:translateY(calc(var(--y) - var(--c)));opacity:1}50%,100%{opacity:0}}
@keyframes bqndLong{0%{transform:translateY(-94px);opacity:1}40%{transform:translateY(calc(var(--y) - 67px))}74%{transform:translateY(calc(var(--y) - 17px));opacity:1}80%,100%{transform:translateY(calc(var(--y) - 17px));opacity:0}}
@keyframes bqndTap{0%,38%{transform:translateY(16px)}45%,50%{transform:none}60%,100%{transform:translateY(16px)}}
@keyframes bqndHold{0%,34%{transform:translateY(16px)}40%,74%{transform:none}84%,100%{transform:translateY(16px)}}
@keyframes bqndSlide{0%,34%{transform:translate(-16px,16px)}40%{transform:translateX(-16px)}52%{transform:translateX(-6px)}64%{transform:translateX(12px)}74%{transform:translateX(20px)}84%{transform:translate(20px,16px)}85%,100%{transform:translate(-16px,16px)}}
@keyframes bqndFlick{0%,38%{transform:translateY(16px)}45%{transform:none}58%,70%{transform:translate(62px,-8px)}80%,100%{transform:translateY(16px)}}
@keyframes bqndHit{0%,44%{opacity:0;scale:.4}46%{opacity:1}62%,100%{opacity:0;scale:1.3}}
@keyframes bqndHitLong{0%,39%{opacity:0}40%,74%{opacity:.9;scale:1}82%,100%{opacity:0;scale:1.3}}
@keyframes bqndHitSlide{0%,39%{opacity:0;translate:-16px}40%{opacity:.9;translate:-16px}74%{opacity:.9;translate:20px;scale:1}82%,100%{opacity:0;translate:20px;scale:1.3}}
@media (prefers-reduced-motion:reduce){.mhbq-coach-ring,.mhbq-coach-bubble,.mhbq-gate-go,.mhbq-coach-arrow,.mhbq-coach-ring.again{animation:none}.mhbq-coach-ring::after{animation:none;opacity:.8}}
`;

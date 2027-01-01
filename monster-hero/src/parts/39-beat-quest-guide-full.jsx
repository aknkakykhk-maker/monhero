// ビートクエストの、本公開で開く遊びの案内(r1226-855・社長「ひとつひとつちゃんとチュートリアルにいれないとよくわかんないよ」)。
//   体験版の形(beatQuestTrialForm)の間は1つも出ない。出し方・見た目・「案内をやめる」は 39-beat-quest-guide.jsx の同じ部品。見た印も同じ seen に足す(新しい保存は作らない)
//   どれも、その画面や札を初めて開いた時に1回だけ。文は1〜2文・数字は計算の値から作る(検査 tools/mode/beat-quest-guide-full-check.js)
const BEAT_QUEST_GUIDE_FULL_STEPS = Object.freeze([
  // 酒場(第5話で3体そろうと開く)
  { id: 'tv-open', t: '「酒場」で、|仲間と並びを|替えられます', tap: true, sel: '[data-rhythm-hub-masmon]:enabled', when: (c) => !!c.story && c.story.cleared.includes(5) },
  { id: 'tv-main', t: '「本編のマスモン」を|押す', tap: true, sel: '[data-beat-quest-tavern-tab="main"][aria-pressed="false"]', when: () => true },
  { id: 'tv-pick', t: '仲間にしたい|マスモンを|押す', tap: true, sel: '[data-tavern-view="list"]:has([data-beat-quest-tavern-tab="main"][aria-pressed="true"]) [data-beat-quest-tavern-list] button', when: () => true },
  { id: 'tv-lane', t: '入れ替える|相手を、||この3体から|選びます', read: true, sel: '[data-tavern-view="detail"] .mhbq-tv-lanes', when: () => true },
  { id: 'tv-go', t: '外した仲間は、|「控え」に|残ります。||Lv も|そのままです', read: true, sel: '[data-beat-quest-tavern-confirm]:enabled', when: (c) => c.seen.includes('tv-lane') },
  // 装備を強くする(防具とアクセ。札を初めて開いた時)
  { id: 'fg-star', t: '上限まで|強化した装備を、||さらに強く|できます', read: true, sel: '[data-beat-quest-gear-forge-tab="star"][aria-pressed="true"]', when: (c) => !c.noGear },
  { id: 'fg-limit', t: '同じ装備を|重ねると、||刻印の枠が|1つ増えます', read: true, sel: '[data-beat-quest-gear-forge-tab="limit"][aria-pressed="true"]', when: (c) => !c.noGear },
  { id: 'fg-inherit', t: 'ほかの装備の|刻印を、|1つ移せます。||渡した装備は|なくなります', read: true, sel: '[data-beat-quest-gear-forge-tab="inherit"][aria-pressed="true"]', when: (c) => !c.noGear },
  { id: 'fg-reroll', t: '刻印を1つ|選ぶと、||別の刻印に|変わります', read: true, sel: '[data-beat-quest-gear-forge-tab="reroll"][aria-pressed="true"]', when: (c) => !c.noGear },
  // 覚醒
  { id: 'aw-what', t: () => `Lv.${BEAT_QUEST_AWAKE.need[0]}になると、|覚醒できます。||全部の能力が|${Math.round(BEAT_QUEST_AWAKE.up * 100)}%上がります`, read: true, sel: '[data-beat-quest-awake-step]', when: (c) => !c.noGear },
  { id: 'aw-mat', t: '使う素材です。||毎週、|受け取れる数が|決まっています', read: true, sel: '[data-beat-quest-awake-mats]', when: (c) => !c.noGear && c.seen.includes('aw-what') },
  // 今週のボス・順位(ボスの名前・曲・日数・隊・始め方は、39-beat-quest-guide.jsx の「やってみる」が教える)
  { id: 'wk-diff', t: '難しいほど、|経験値と|順位の点が|増えます', read: true, sel: '[data-beat-quest-diff]', when: () => true },
  { id: 'wk-rank', t: '今週の順位です。||月曜の朝に、|新しい週が|始まります', read: true, sel: '[data-beat-quest-rank]', when: () => true },
  // クリアした話の2つの遊び
  { id: 'lp-rush', t: '好きな曲を|1曲演奏して、||手下を|倒し続けます', read: true, sel: '[data-beat-quest-rush-go]', when: (c) => !!c.story && c.story.cleared.length > 0 },
]);
// 今の形で出す段(体験版の形では、今までの段だけ)
const beatQuestGuideSteps = (() => { let all = null; return () => (beatQuestTrialForm() ? BEAT_QUEST_TUTORIAL_STEPS : (all = all || [...BEAT_QUEST_TUTORIAL_STEPS, ...BEAT_QUEST_GUIDE_FULL_STEPS])); })();

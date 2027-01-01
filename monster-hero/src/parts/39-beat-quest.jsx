// ==================== ビートクエスト(モンヒロビートの新しい遊び・完全ハクスラ型)の計算(2026-12-11 段1) ====================
// 台帳 r1211-019・r1211-020・r1211-022。案: docs/progress/beat-hackslash-mode-2026-12-11/PLAN.md
// 芯は「ノーツを叩くこと自体が攻撃になる」: 6レーンを左・中・右の2レーンずつに分け、マスモンを1体ずつ置く(3体)。
//   叩いた所の子がボスを攻撃し、コンボで倍率が上がる(MISS で戻る)。ボスの攻撃は「守るノーツ」の時間として来て、叩けば防ぎ、落とすと傷。
//   ゲージが満ちた子は、次に自分の所を叩いたときに必殺を出す。曲の盛り上がり(後半)でボスが本気になる。
// 譜面・判定・点数・自己ベスト・全国ランキングには触れない。演奏画面のライフを「パーティの体力」に置きかえるだけ(30-rhythm-play.jsx の dungeon.quest)。
// マスモンのレベルと強さはこのモードだけの物(バトルの能力値は使わない・r1211-020)。保存は新しいキー mh_beat_quest_*_v1 だけ。
// 公開の印は偽。見る印 mh_beat_quest_preview_proto を入れた端末だけに出る(入口まとめも同じ印・12/14 4時のダンジョン v2 の見え方は変えない)。

// 見る印(mh_beat_quest_preview_proto)を読むのは画面の部品(80-screen-rhythm-quest.jsx の beatQuestOpen)。ここは計算だけ
const BEAT_QUEST_RELEASE = true;
// 体験版(r1212-001 追記「体験版は装備なし」)。真のあいだは装備の入口(クエストの画面の「装備」の札)を出さず、戦いの合間の落とし物も出さない。
//   装備まわりは別の会話が印を切ったまま作っている。装備を出すときにこれを偽にする
const BEAT_QUEST_TRIAL_NO_GEAR = false;
// 体験版で遊べる最後の章(r1212-001 追記・社長 12/14「第1章まで」「つづくで閉じる」)。これより後の章は地図のタブ・出発・修行の場を出さず、
//   第1章を全部クリアした地図に「第2章につづく」の札を出す。見る印の端末でも閉じる。第2章を作り続けるときは数字を上げる(null で全部の章)。
//   撮る道具・検査だけ全部の章を開ける抜け道は画面の側(80-screen-rhythm-quest.jsx の beatQuestLastChapter)
const BEAT_QUEST_TRIAL_LAST_CHAPTER = 1;
// 体験版の形の印(社長 12/25・r1223-633〜642)。真のあいだは、相棒は3体・第1章の話とクエストバトルと修行の場と装備だけ。
//   ラッシュ・今週のボス・ランキング・覚醒・進化・限界突破・酒場の仲間集め・使える子のいない武器を閉じる。偽にすると全部入りに戻る(作った物は消していない)。
//   画面と遊びの門は beatQuestTrialForm()。全部入りを見る検査・撮る道具だけ __mhBeatQuestFull = true で開ける。
//   ランキングの通信と、公開中の無限回廊が渡す番人の石は、抜け道を通さずこの印だけで止める(beatQuestRankOn・beatQuestRankFetch・beatQuestAwakeMatsOn)
//   端末の記録は、今のキーのまま(名前・意味・中身を変えない)。本番へ何を引き継ぐかは docs/spec/BEAT_QUEST_TRIAL.md
const BEAT_QUEST_TRIAL = true;
// デバッグの「ビートクエストを試す」を入れた端末か。武器を持った姿とアビリティも、公開した時と同じに出すために見る(1秒ごとに読み直す。戦いの間に何度も呼ばれるため)
const BEAT_QUEST_TRY = { at: 0, on: false };
const beatQuestTryOn = () => { const now = Date.now(); if (Math.abs(now - BEAT_QUEST_TRY.at) > 1000) { BEAT_QUEST_TRY.at = now; BEAT_QUEST_TRY.on = typeof beatQuestPreviewOn === 'function' && beatQuestPreviewOn(); } return BEAT_QUEST_TRY.on; };
const BEAT_QUEST_TRIAL_TEAM = Object.freeze(['Mocchi', 'Tiger', 'Suezo']);
// 手元の検査でだけ、従来の試遊設定と一時的な印の両方がそろうと第2章まで開く。体験版の入口には足さない。
const beatQuestPortTryOn = () => globalThis.__mhBeatQuestPortTry === true && typeof beatQuestPreviewOn === 'function' && beatQuestPreviewOn();
// 第3章も同じく再読込まで。第2章を試している間だけ開く。
const beatQuestIslandTryOn = () => globalThis.__mhBeatQuestIslandTry === true && beatQuestPortTryOn();
const beatQuestTrialForm = () => BEAT_QUEST_TRIAL === true && globalThis.__mhBeatQuestFull !== true && !beatQuestPortTryOn();
// 本公開でも、まだ開けない物(窓口のおすすめの形・社長に聞いている。どちらも真にすると開く)
//   今週のボスと覚醒 … 今の武器とアビリティが今週のボスに効くようになるまで閉じる。開いた後も、出すのは第10話の後(覚醒の魂は今週のボスでもらうので、一緒に開ける)
//   進化 … 素材の「進化の石」を渡す所が無いので閉じる
//   検査・撮る道具の全部入り(__mhBeatQuestFull)では、今までどおり全部見える。本公開と同じ見え方で見る時だけ __mhBeatQuestLikeReal = true を足す
const BEAT_QUEST_WEEKLY_ON = false;
const BEAT_QUEST_EVOLVE_ON = false;
const beatQuestFullLook = () => globalThis.__mhBeatQuestFull === true && globalThis.__mhBeatQuestLikeReal !== true;
const beatQuestWeeklyShown = (story) => !beatQuestTrialForm() && (beatQuestFullLook() || (BEAT_QUEST_WEEKLY_ON && !!(story && Array.isArray(story.cleared) && story.cleared.includes(10))));
const beatQuestEvolveShown = () => !beatQuestTrialForm() && (beatQuestFullLook() || BEAT_QUEST_EVOLVE_ON);
// 体験版で出す武器の種類か(3体のだれかが使える種類だけ。全部入りでは全部)
const beatQuestTrialFormOk = (form) => !beatQuestTrialForm() || typeof beatQuestArmCan !== 'function' || BEAT_QUEST_TRIAL_TEAM.some((sp) => beatQuestArmCan(sp, form));
// 体験版の終わりの文(地図・入口・ヘルプ・更新履歴で同じ文にそろえる)
const BEAT_QUEST_TRIAL_END = Object.freeze({ title: '第1章クリア！', text: '体験版はここまでです。続きは正式版で遊べます。', carry: '正式版へ引き継ぐ物：装備・素材などの持ち物、共有経験値、見つけた合体技。最初からになる物：モンスターのLv・アビリティ・名前・色、物語。' });
// 題字のロゴ(英字「BeatQuest」・社長の元絵を余白を切って 800 幅に整えた物・r1213-001 追記34)。使う所: モード選びの帯・入口の画面の上の題・物語の始まりの題字
const BEAT_QUEST_LOGO_ART = 'images/ui/beat-quest-logo.webp';

// BEAT_QUEST_FRESH_NOTE ── 体験版の再開で全員1から(社長 12/17「みんな最初からで1からのスタート」・台帳 r1217 ビート部)
//   ビートクエストの進みのキーを _v1 から _v2 へ分けた(隊・経験値・物語・案内・相棒・専用武器と持ち方・今週の受け取り数・自己ベスト・画面の覚え・確定の印)。
//   試遊した人も初めての人も、_v2 が無いので第1話の相棒選びから始まる。_v1 は端末に残したまま読まない・書かない・消さない(保存の決まり⑦)。
//   一度きりの写しはしない(写す物が無い)ので専用の印も要らない。装備は専用の袋 BEAT_QUEST_GEAR_BAG(80-screen-rhythm-dungeon.jsx)。
//   変えないもの: ランキングの控え mh_beat_quest_rank_v1 と送信・点の式、共通の装備 mh_gear_common_*(ダンジョンではそのまま使う)、見る印
const BEAT_QUEST_PARTY_KEY = 'mh_beat_quest_open_party_v2'; // 体験版の再開で全員1から(12/17・_v1 は消さず読まないだけ。BEAT_QUEST_FRESH_NOTE)
const BEAT_QUEST_BEST_KEY = 'mh_beat_quest_open_best_v2'; // 体験版の再開で全員1から(12/17・_v1 は消さず読まないだけ。BEAT_QUEST_FRESH_NOTE)
const BEAT_QUEST_SLOTS = 3; // 左・中・右

// このモードだけの6属性(2026-12-13 社長「属性は闇と光もついかできる？」→ 光・闇を足す)。弱点を突くと 1.3倍
//   光と闇はおたがいに得意。4属性と光・闇のあいだは相性なし。相性の表は 39-beat-quest-turn.jsx の BEAT_QUEST_EL_GOOD(4属性は回る輪 水 → 火 → 風 → 土 → 水・§13-1)。
//   印は BEAT_QUEST_EL_MARK(下)の形
const BEAT_QUEST_ELEMENTS = Object.freeze({
  fire: Object.freeze({ id: 'fire', label: '火', color: '#f87171' }),
  water: Object.freeze({ id: 'water', label: '水', color: '#60a5fa' }),
  wind: Object.freeze({ id: 'wind', label: '風', color: '#4ade80' }),
  earth: Object.freeze({ id: 'earth', label: '土', color: '#facc15' }),
  // 光と闇(社長 12/13「闇と光もついかできる？」)。光と闇はお互いに得意・4属性との間は得意も苦手も無い
  light: Object.freeze({ id: 'light', label: '光', color: '#fde68a' }),
  dark: Object.freeze({ id: 'dark', label: '闇', color: '#a855f7' }),
});
const BEAT_QUEST_ELEMENT_ORDER = Object.freeze(['fire', 'water', 'wind', 'earth', 'light', 'dark']);
const BEAT_QUEST_WEAK_MUL = 1.3;
// 属性のマーク(社長 12/13「属性も見た目わかりやすくシンプルにしてね。火のマークとか」)。字ではなく形で見分ける。
//   火=炎・水=しずく・風=渦・土=岩・光=輝き・闇=三日月。色は1色ずつ・線の少ない形。画像ファイルは増やさず図形で描く(16px でも見分けがつく)。
//   ゲーム全体で同じ物を使う(戦いの画面・マスモン選びの札・属性で絞るつまみ・装備の刻印)。部品は 39-beat-quest-battle.jsx の BeatQuestElementIcon(このファイルは画面を持たない)
const BEAT_QUEST_EL_MARK = Object.freeze({
  fire: Object.freeze({ color: '#ef4444', d: 'M12 2.5c.6 3.6 3.2 5.2 4.6 7.6 1.9 3.2.6 9.4-4.6 9.4S5.5 13.3 7.4 10c.8-1.4 1.6-2.2 1.8-4 1.3 1 1.7 2.4 1.7 3.8C12.6 8 12.9 5.6 12 2.5z' }),
  water: Object.freeze({ color: '#3b82f6', d: 'M12 2.5S5.5 10 5.5 14.6a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z' }),
  wind: Object.freeze({ color: '#22c55e', stroke: 'M3.5 9h10.5a3.2 3.2 0 1 0-3.2-3.2M3.5 13.5h14a3.2 3.2 0 1 1-3.2 3.2M3.5 18h6' }),
  earth: Object.freeze({ color: '#b7791f', d: 'M2.5 19.5 6.5 9l4.5-4 4 3 2 3.5 4.5 8z' }),
  light: Object.freeze({ color: '#fde68a', d: 'M12 1.5c.9 5.6 3.6 8.6 9.5 10.5-5.9 1.9-8.6 4.9-9.5 10.5-.9-5.6-3.6-8.6-9.5-10.5 5.9-1.9 8.6-4.9 9.5-10.5z' }),
  dark: Object.freeze({ color: '#a855f7', d: 'M15.5 2.8A9.5 9.5 0 1 0 21.2 16 7.6 7.6 0 0 1 15.5 2.8z' }),
});

// 必殺の種類。blast = 大きな一撃 / heal = パーティの体力を戻す / stall = 次のボスの攻撃を止める
const BEAT_QUEST_SKILL_KINDS = Object.freeze({
  blast: Object.freeze({ id: 'blast', note: '大きな一撃' }),
  heal: Object.freeze({ id: 'heal', note: '体力を戻す' }),
  stall: Object.freeze({ id: 'stall', note: '次の攻撃を止める' }),
});

// 隊員にできる種族(見た目と名前はゲームの味方モンスターの絵を使う)。強さはこのモードだけの数字
// spd … すばやさ(Lv.1 の値・1レベルで +1。r1212-001 追記・社長「すばやさも表示して、ビークエ用の数字にして」)。
//   今週のボスは 58〜66。低いレベルではボスが先に動きやすく、育てると先に動ける釣り合い(速い ピクシー・ライガー/遅い ゴーレム・ジャック)
const BEAT_QUEST_SPECIES = Object.freeze({
  Mocchi: Object.freeze({ id: 'Mocchi', el: 'fire', atk: 14, hp: 110, spd: 52, skill: 'blast', skillName: 'モッチ砲' }),
  Tiger: Object.freeze({ id: 'Tiger', el: 'water', atk: 16, hp: 90, spd: 58, skill: 'blast', skillName: '雷撃' }),
  Pixie: Object.freeze({ id: 'Pixie', el: 'fire', atk: 12, hp: 80, spd: 60, skill: 'heal', skillName: 'いやしの風' }),
  Golem: Object.freeze({ id: 'Golem', el: 'earth', atk: 18, hp: 140, spd: 42, skill: 'blast', skillName: '合掌' }),
  Suezo: Object.freeze({ id: 'Suezo', el: 'wind', atk: 13, hp: 85, spd: 54, skill: 'stall', skillName: 'にらみ' }),
  Ham: Object.freeze({ id: 'Ham', el: 'earth', atk: 12, hp: 95, spd: 50, skill: 'heal', skillName: 'ひと休み' }),
  // 音楽の子(社長「音楽と言ったらジャックとパンドラもいれたい」12/11)。技は 39-beat-quest-turn.jsx の音楽の技
  Pandora: Object.freeze({ id: 'Pandora', el: 'light', atk: 16, hp: 90, spd: 56, skill: 'blast', skillName: '堕天のデュエット' }),
  Jack: Object.freeze({ id: 'Jack', el: 'fire', atk: 17, hp: 120, spd: 48, skill: 'blast', skillName: 'パンプキングルーヴ' }),
  // 製品版で増やす23体(r1212-001 追記17「23体一度に31種」・docs/progress/beat-quest-roster-2026-12-12/PLAN.md の表)。
  //   属性は PLAN.md §8(2026-12-13 社長「これでいこう」の形): 火5・水5・風5・土6・光5・闇5
  // 火
  Kyubi: Object.freeze({ id: 'Kyubi', el: 'light', atk: 14, hp: 80, spd: 56, skill: 'stall', skillName: 'ゆうわく' }),
  Eiki: Object.freeze({ id: 'Eiki', el: 'fire', atk: 16, hp: 80, spd: 60, skill: 'blast', skillName: '華影緋閃' }),
  Ark: Object.freeze({ id: 'Ark', el: 'water', atk: 12, hp: 95, spd: 52, skill: 'heal', skillName: '聖光よ奇跡を灯せ' }),
  Dreamy: Object.freeze({ id: 'Dreamy', el: 'light', atk: 17, hp: 105, spd: 50, skill: 'blast', skillName: 'おもちゃの爆弾' }),
  Mitarashi: Object.freeze({ id: 'Mitarashi', el: 'fire', atk: 13, hp: 100, spd: 48, skill: 'stall', skillName: '火の粉吹雪' }),
  MelWhip: Object.freeze({ id: 'MelWhip', el: 'wind', atk: 11, hp: 120, spd: 46, skill: 'heal', skillName: 'ライスシャワー' }),
  // 水
  Undine: Object.freeze({ id: 'Undine', el: 'water', atk: 13, hp: 80, spd: 60, skill: 'stall', skillName: 'アイスコフィン' }),
  Orihime: Object.freeze({ id: 'Orihime', el: 'light', atk: 12, hp: 90, spd: 55, skill: 'heal', skillName: '織姫のくちづけ' }),
  Illumine: Object.freeze({ id: 'Illumine', el: 'dark', atk: 17, hp: 85, spd: 54, skill: 'blast', skillName: 'エーテルアイス' }),
  Snegurochka: Object.freeze({ id: 'Snegurochka', el: 'water', atk: 15, hp: 85, spd: 57, skill: 'blast', skillName: 'クリスタルアロー' }),
  Oboro: Object.freeze({ id: 'Oboro', el: 'water', atk: 11, hp: 125, spd: 45, skill: 'heal', skillName: '恵みの雨' }),
  // 風
  Mia: Object.freeze({ id: 'Mia', el: 'wind', atk: 15, hp: 80, spd: 59, skill: 'blast', skillName: 'ボイスバン' }),
  Zan: Object.freeze({ id: 'Zan', el: 'dark', atk: 18, hp: 80, spd: 52, skill: 'blast', skillName: 'リバースレイド' }),
  Ghost: Object.freeze({ id: 'Ghost', el: 'wind', atk: 13, hp: 90, spd: 52, skill: 'stall', skillName: 'びっくりドクロ' }),
  Iblis: Object.freeze({ id: 'Iblis', el: 'dark', atk: 15, hp: 110, spd: 49, skill: 'blast', skillName: '裁きの光よ下れ' }),
  // 土
  Monol: Object.freeze({ id: 'Monol', el: 'earth', atk: 11, hp: 140, spd: 40, skill: 'stall', skillName: '超おんぱ' }),
  Yggdrasil: Object.freeze({ id: 'Yggdrasil', el: 'wind', atk: 11, hp: 130, spd: 44, skill: 'heal', skillName: 'コスモフルーツ' }),
  KenshiMocchi: Object.freeze({ id: 'KenshiMocchi', el: 'dark', atk: 16, hp: 95, spd: 53, skill: 'blast', skillName: 'ソニック・リープ' }),
  Plant: Object.freeze({ id: 'Plant', el: 'earth', atk: 16, hp: 110, spd: 46, skill: 'blast', skillName: '種マシンガン' }),
  Yaobikuni: Object.freeze({ id: 'Yaobikuni', el: 'earth', atk: 12, hp: 100, spd: 50, skill: 'stall', skillName: 'アクアドーム' }),
  Spooky: Object.freeze({ id: 'Spooky', el: 'earth', atk: 16, hp: 100, spd: 54, skill: 'blast', skillName: 'スリーセブン' }),
  // コラボの2体(2026-12-13 社長「使ってよい」)。名前・絵・必殺の名前はゲームにもう出ている物だけ
  Melody: Object.freeze({ id: 'Melody', el: 'light', atk: 12, hp: 115, spd: 48, skill: 'heal', skillName: 'ピアノワルツ' }),
  Kuromy: Object.freeze({ id: 'Kuromy', el: 'dark', atk: 17, hp: 110, spd: 49, skill: 'blast', skillName: 'ドクロボム' }),
  // フロリエル(2026-12-19・公開の印 FLORIEL_OPEN)。アーク(水・癒し)とイブリース(闇)の間の支え役。数字は今の幅の中
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? { Floriel: Object.freeze({ id: 'Floriel', el: 'light', atk: 13, hp: 100, spd: 51, skill: 'heal', skillName: '雪原の花よ奇跡を灯せ' }) } : {}),
});
const BEAT_QUEST_SPECIES_IDS = Object.freeze(Object.keys(BEAT_QUEST_SPECIES));
const BEAT_QUEST_DEFAULT_PARTY = Object.freeze(['Mocchi', 'Tiger', 'Pixie']);
// 表に無い種族(これから増える子を連れてきたとき)は、種族の元の数字の比だけを使ってこのモードの数字を作る。
//   育てた能力値・ランク・レベルは使わない(r1211-022 Q3「見た目と名前だけ」)。属性は種族の名前から火・水・風・土のどれかに決める
const BEAT_QUEST_ELEMENT_IDS = Object.freeze(['fire', 'water', 'wind', 'earth']);
const beatQuestSpeciesOf = (id) => {
  if (typeof id !== 'string') return null;
  if (BEAT_QUEST_SPECIES[id]) return BEAT_QUEST_SPECIES[id];
  const base = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[id] : null;
  if (!base || base.debugOnly) return null;
  let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  // 上限と下限は表の幅にそろえる(r1212-001 追記17「表の数字にそろえる」: 攻撃 11〜18・体力 80〜140・すばやさ 40〜60)
  const atk = Math.max(11, Math.min(18, Math.round(8 + (Number(base.baseAtk) || 140) / 18)));
  const hp = Math.max(80, Math.min(140, Math.round(50 + (Number(base.baseHp) || 500) / 10)));
  const spd = Math.max(40, Math.min(60, Math.round(28 + (Number(base.baseGuts) || 120) / 5)));
  const skill = (Number(base.baseHp) || 0) >= 700 ? 'heal' : (Number(base.baseGuts) || 0) >= 160 ? 'stall' : 'blast';
  const skillName = base.unique && typeof base.unique.name === 'string' ? base.unique.name.slice(0, 10) : '必殺';
  return Object.freeze({ id, el: BEAT_QUEST_ELEMENT_IDS[h % 4], atk, hp, spd, skill, skillName });
};
// 隊員の経験値・付けた技のしまい場所の名前。種族の子は種族の名前、育てたマスモンから連れてきた子は「m:元の id」
const BEAT_QUEST_FROM_RE = /^[\w:.-]{1,64}$/;
const beatQuestMemberKey = (m) => (m && m.from ? `m:${m.from}` : (m && m.sp) || '');
const beatQuestKeyOk = (k) => typeof k === 'string' && (!!BEAT_QUEST_SPECIES[k] || (/^m:/.test(k) && BEAT_QUEST_FROM_RE.test(k.slice(2))));

// ボス(週替わり・月曜4時)。曲は無料のボス曲から。絵は敵の絵。弱点の属性が1つ
const BEAT_QUEST_BOSSES = Object.freeze([
  Object.freeze({ id: 'lamia', name: 'ラミア', songId: 'lamia', img: 'images/enemies/lamia.png', weak: 'fire', atk: 0.07 }),
  Object.freeze({ id: 'durahan', name: 'デュラハン', songId: 'grievous_lady', img: 'images/enemies/durahan.png', weak: 'water', atk: 0.08 }),
  Object.freeze({ id: 'naga', name: 'ナーガ', songId: 'sheriruth', img: 'images/enemies/naga.png', weak: 'earth', atk: 0.08 }),
]);
const BEAT_QUEST_BOSS_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_BOSSES.map((b) => [b.id, b])));
// 選べる難易度(段1)。ボスの体力はノーツ数から決まるので、難しいほど体力も多い
// 2026-12-13 r1213-001 追記14 社長「マスターとヘルも」: 5段(段1〜5)
const BEAT_QUEST_DIFFS = Object.freeze(['NORMAL', 'HARD', 'EXPERT', 'MASTER', 'HELL']);

// 週の区切り(月曜4時 JST)。今のダンジョンと同じ区切り(rhythmDungeonWeekKey)があればそれを使う
const beatQuestWeekKey = (nowMs = Date.now()) => {
  if (typeof rhythmDungeonWeekKey === 'function') return rhythmDungeonWeekKey(nowMs);
  const d = new Date(Number(nowMs) + 9 * 3600000 - 4 * 3600000); const day = (d.getUTCDay() + 6) % 7;
  const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day));
  return m.toISOString().slice(0, 10);
};
// 今週のボス(週の文字から決める。同じ週はだれでも同じボス)
const beatQuestWeeklyBoss = (week = beatQuestWeekKey()) => {
  let h = 0; for (const c of String(week)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return BEAT_QUEST_BOSSES[h % BEAT_QUEST_BOSSES.length];
};

// ── レベル(このモードだけ)と覚醒 ──
// 覚醒の表(r1213-003 の続き・窓口の判断 12/15 案A)。レベルに上限は無い(青天井・r1213-003)。覚醒は段ごとに全部の能力を +5% する役目。
//   need[n] … 段 n → n+1 に要る Lv(30・50)/ up … 1段あたりの能力の上乗せ / cost[n] … 段 n → n+1 に要る素材(soul 今週のボスの魂・keeper 無限回廊の番人の石)
//   保存は今のまま(party.awake の段 0〜2・新しいキーは無い)。前の形(Lv 上限 50 → 60 → 70)で覚醒した子は、同じ段のまま能力の上乗せとして読む
const BEAT_QUEST_AWAKE = Object.freeze({
  need: Object.freeze([30, 50]),
  up: 0.05,
  cost: Object.freeze([Object.freeze({ soul: 3, keeper: 1 }), Object.freeze({ soul: 6, keeper: 2 })]),
});
const BEAT_QUEST_AWAKE_MAX = BEAT_QUEST_AWAKE.need.length;
const beatQuestAwakeNum = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Math.min(BEAT_QUEST_AWAKE_MAX, Math.floor(Number(v)))) : 0);
// 覚醒の段の能力の倍率(段0 = 1・段2 = 1.1)
const beatQuestAwakeMul = (aw) => 1 + BEAT_QUEST_AWAKE.up * beatQuestAwakeNum(aw);
// 経験値の共通表(12/18 12:07決定)。Lv51からは従来どおり、1Lvごとに +4% ずつ必要量を重くする(r1213-003)。
const BEAT_QUEST_EXP_HEAVY = Object.freeze({ from: 50, step: 0.04 });
const BEAT_QUEST_EXP_EASY = Object.freeze({ to: 10, join: 10 });
const beatQuestAdventureBaseExp = (enemyLv) => 29 * (enemyLv + 1);
const beatQuestExpToNext = (lv) => {
  // Lv10 までは、同じ強さの話を1回終えると1つ上がる。Lv11〜20 で元の重さへなめらかに戻し、Lv20 からは前と同じ(12/24 r1223-373・374)。
  //   前より多く要る Lv は無いので、貯めた経験値の Lv が下がる人はいない
  const L = Math.max(1, Math.floor(Number(lv) || 1)), b = Math.round(beatQuestAdventureBaseExp(L) * (1 + Math.pow(L - 1, 0.75) * Math.max(0, Math.min(1, (L - BEAT_QUEST_EXP_EASY.to) / BEAT_QUEST_EXP_EASY.join))));
  return L > BEAT_QUEST_EXP_HEAVY.from ? Math.round(b * (1 + BEAT_QUEST_EXP_HEAVY.step * (L - BEAT_QUEST_EXP_HEAVY.from))) : b;
};
// 経験値 → Lv(上限なし)。aw は前の形の呼び方に合わせて受け取るだけ(Lv には効かない)。into … 今の Lv で貯まった分 / need … 次までに要る分
const BEAT_QUEST_LEVEL_LOOP = 100000; // 壊れた大きな値でも止まる回数の上限(この Lv には届かない)
const beatQuestLevelOf = (exp, aw = 0) => {
  void aw;
  let lv = 1, need = beatQuestExpToNext(1), left = Math.max(0, Math.floor(Number(exp) || 0));
  while (left >= need && lv < BEAT_QUEST_LEVEL_LOOP) { left -= need; lv += 1; need = beatQuestExpToNext(lv); }
  return { lv, into: left, need };
};
// レベルで伸びる攻撃・体力(1レベルで 1.2%・r1215-010 PLAN.md §3。39-beat-quest-turn.jsx の BEAT_QUEST_LV_GROW と同じ)
const beatQuestStatAt = (base, lv) => Math.round(base * (1 + 0.012 * (Math.max(1, lv) - 1)));
// すばやさは1レベルで +1(攻撃・体力と同じ 4% だと Lv.5〜8 で全員がボスより先に動き、番の順の駆け引きが無くなる)
const beatQuestSpeedAt = (base, lv) => Math.round((Number.isFinite(base) ? base : 50) + (Math.max(1, lv) - 1));

const BEAT_QUEST_NAME_MAX = 12; // 育てた子(マスモン)の名前と同じ(60-app.jsx renameMasuMon)
const beatQuestLookName = (v) => (typeof v === 'string' ? v.trim().slice(0, BEAT_QUEST_NAME_MAX) : '');
const beatQuestNormalizeLook = (raw) => {
  const look = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return look;
  for (const [k, x] of Object.entries(raw)) {
    if (!beatQuestKeyOk(k) || !x || typeof x !== 'object' || Array.isArray(x)) continue;
    const name = beatQuestLookName(x.name);
    const colors = Array.isArray(x.colors) ? x.colors.slice(0, 8).map((c) => (typeof c === 'string' && c.length <= 32 ? c : null)) : null;
    // ask … 物語の中で、まだ名前(2)・色(1)を聞いていない印(39-beat-quest-starter.jsx)。無ければ聞かない
    const v = { ...(name ? { name } : {}), ...(colors ? { colors } : {}), ...(x.ask === 1 || x.ask === 2 ? { ask: x.ask } : {}) };
    if (Object.keys(v).length) look[k] = v;
  }
  return look;
};
// ── 保存の形(読むときは必ず整える) ──
// 隊員: { members: [{ sp: 種族, exp, name? }] ×3 } 。並びが左・中・右
const beatQuestNormalizeParty = (raw) => {
  const list = raw && Array.isArray(raw.members) ? raw.members : [];
  const members = Array.from({ length: BEAT_QUEST_SLOTS }, (_, i) => {
    const m = list[i] && typeof list[i] === 'object' ? list[i] : null;
    // 育てたマスモンから連れてきた子(段2): 写すのは見た目(種族・染めた色)と名前だけ。from は元のマスモンの id(読むだけ・書かない)
    const from = m && typeof m.from === 'string' && BEAT_QUEST_FROM_RE.test(m.from) ? m.from : '';
    const okSp = m && (BEAT_QUEST_SPECIES[m.sp] || (from && beatQuestSpeciesOf(m.sp)));
    const sp = okSp ? m.sp : BEAT_QUEST_DEFAULT_PARTY[i];
    const exp = okSp && Number.isFinite(Number(m.exp)) ? Math.max(0, Math.floor(Number(m.exp))) : 0;
    const name = okSp && typeof m.name === 'string' && m.name.trim() ? m.name.trim().slice(0, 12) : '';
    // 染めた色は部位ごとの並び(空きの null にも意味がある)。並びを詰めずに、字でない物は null にする
    const colors = okSp && from && Array.isArray(m.colors) ? m.colors.slice(0, 8).map((c) => (typeof c === 'string' && c.length <= 32 ? c : null)) : [];
    return { sp, exp, ...(okSp && from ? { from } : {}), ...(name ? { name } : {}), ...(colors.some((c) => c !== null) ? { colors } : {}) };
  });
  // 覚醒の段(2026-12-12 に足した項目。無い・壊れている子は 0)。しまい場所ごとに 1〜2 を覚える(並びを替えても残る)。
  //   隊員の aw は、この表から写した物(読む時はいつも表から作り直す。表が正)
  const awake = {};
  if (raw && raw.awake && typeof raw.awake === 'object') for (const [k, x] of Object.entries(raw.awake)) { const v = beatQuestAwakeNum(x); if (beatQuestKeyOk(k) && v > 0) awake[k] = v; }
  members.forEach((m) => { const v = awake[beatQuestMemberKey(m)]; if (v) m.aw = v; });
  // 経験値のしまい場所(並びを替えても育てた分は残る)。種族の名前か「m:元の id」
  const bank = {};
  if (raw && raw.bank && typeof raw.bank === 'object') for (const [k, x] of Object.entries(raw.bank)) { const v = Number(x); if (beatQuestKeyOk(k) && Number.isFinite(v) && v > 0) bank[k] = Math.floor(v); }
  members.forEach((m) => { m.exp = Math.max(m.exp, bank[beatQuestMemberKey(m)] || 0); }); // 経験値は減らない。隊員の側が欠けていても、しまい場所の分から続ける
  // 付けた技(ターン制・②。2026-12-11 に足した項目。無い・壊れている子は自動で選ぶ)。しまい場所ごとに技の id の文字だけを4つまで覚える
  //   武器のわざの id(wq:武器の uid:枠・段3)は武器の uid が長いと24字を超えるので、その形だけは長くても残す
  const techs = {};
  if (raw && raw.techs && typeof raw.techs === 'object') for (const [k, x] of Object.entries(raw.techs)) {
    if (!beatQuestKeyOk(k)) continue;
    const list = Array.isArray(x) ? [...new Set(x.filter((y) => typeof y === 'string' && y.length > 0 && (y.length <= 24 || (typeof BEAT_QUEST_WEAPON_TECH_RE !== 'undefined' && BEAT_QUEST_WEAPON_TECH_RE.test(y)) || /^wa:[\w-]{1,40}(?::2)?$/.test(y))))].slice(0, 4) : [];
    if (list.length) techs[k] = list;
  }
  // 名前と染め(⑦・社長 12/15「最初に選んだモンスターや途中加入のモンスターの名前を変えさせて。染色も」・2026-12-15 に足した項目)。
  //   しまい場所ごとに { name?(12字まで・育てた子の名前と同じ決まり), colors?(部位ごとの色・全部 null = 染めていない) }。無い・壊れている子は今のまま
  //   隊員の name・colors は、この表があれば表から写す(表が正・並びを替えても残る)
  const look = beatQuestNormalizeLook(raw && raw.look);
  members.forEach((m) => {
    const v = look[beatQuestMemberKey(m)]; if (!v) return;
    if (v.name) m.name = v.name;
    if (Array.isArray(v.colors)) { if (v.colors.some((c) => c !== null)) m.colors = v.colors; else delete m.colors; }
  });
  return { members, bank, ...(Object.keys(techs).length ? { techs } : {}), ...(Object.keys(awake).length ? { awake } : {}), ...(Object.keys(look).length ? { look } : {}) };
};
// 隊員の覚醒の段(表が正)
const beatQuestAwakeOf = (party, key) => beatQuestAwakeNum(party && party.awake && party.awake[key]);
// 覚醒できるか。{ ok, why, aw, cost, lv, need }。why … max(もう上まで)・lv(Lv が覚醒できる Lv に届いていない)・mats(素材が足りない)
const beatQuestAwakenCheck = (party, mats, key) => {
  const aw = beatQuestAwakeOf(party, key);
  const m = party && Array.isArray(party.members) ? party.members.find((x) => beatQuestMemberKey(x) === key) : null;
  const exp = m ? m.exp : (party && party.bank && party.bank[key]) || 0;
  const { lv } = beatQuestLevelOf(exp, aw);
  const cost = aw >= BEAT_QUEST_AWAKE_MAX ? null : BEAT_QUEST_AWAKE.cost[aw];
  const need = cost ? BEAT_QUEST_AWAKE.need[aw] : 0; // 覚醒できる Lv
  const have = (k) => (mats && Number.isFinite(mats[k]) ? mats[k] : 0);
  const why = !beatQuestKeyOk(key) ? 'key' : !cost ? 'max' : lv < need ? 'lv' : have('soul') < cost.soul || have('keeper') < cost.keeper ? 'mats' : '';
  return { ok: !why, why, aw, cost, lv, need };
};
// 覚醒する(素材を払って段を1つ上げる)。できない時は null(何も減らない)
const beatQuestAwaken = (party, mats, key) => {
  const c = beatQuestAwakenCheck(party, mats, key); if (!c.ok) return null;
  const awake = { ...(party.awake || {}), [key]: c.aw + 1 };
  return { party: beatQuestNormalizeParty({ ...party, awake }), mats: { ...mats, soul: mats.soul - c.cost.soul, keeper: mats.keeper - c.cost.keeper }, aw: c.aw + 1 };
};
// 自己ベスト: { week, bossId, best(1回の戦いで与えた最大ダメージ), wins, plays }
const beatQuestNormalizeBest = (raw, week = beatQuestWeekKey()) => {
  const ok = raw && typeof raw === 'object' && raw.week === week;
  const n = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
  return { week, bossId: ok && BEAT_QUEST_BOSS_BY_ID[raw.bossId] ? raw.bossId : beatQuestWeeklyBoss(week).id, best: ok ? n(raw.best) : 0, wins: ok ? n(raw.wins) : 0, plays: ok ? n(raw.plays) : 0 };
};

// 隊員の今の強さ(種族の土台 × レベル)。12/14 案A: ライフ・ちから・かしこさ・丈夫さ・素早さ(beatQuestStatsAt・39-beat-quest-turn.jsx)。
//   画面の数字は atk(攻撃 = ちからとかしこさの大きい方)・def(防御 = 丈夫さ)・hp(体力 = 100 + ライフ × 1.5)・spd(素早さ)
const beatQuestMemberStats = (m) => {
  const sp = beatQuestSpeciesOf(m && m.sp) || BEAT_QUEST_SPECIES.Mocchi;
  const lv = beatQuestLevelOf(m && m.exp, m && m.aw).lv;
  // 覚醒の段で全部の能力を上乗せ(案A・39-beat-quest-turn.jsx の beatQuestAwakeStats)
  return { sp: sp.id, el: sp.el, lv, ...beatQuestAwakeStats(beatQuestStatsAt(sp.id, lv), m && m.aw), skill: sp.skill, skillName: sp.skillName };
};

// ── 1回の戦いの組み立て(曲の譜面から。譜面は読むだけ) ──
const BEAT_QUEST_GUARD_FIRST_MS = 15000; // 最初の攻撃は始まってから約15秒後
const BEAT_QUEST_GUARD_EVERY_MS = 22000; // 攻撃の間隔(本気になると 15秒)
const BEAT_QUEST_GUARD_EVERY_RAGE_MS = 15000;
const BEAT_QUEST_GUARD_LEN_MS = 3600; // 守るノーツの時間
const BEAT_QUEST_WARN_MS = 2600; // 来る前に知らせる長さ
const BEAT_QUEST_RAGE_AT = 0.62; // 曲の 62% を過ぎたら本気
const beatQuestComboMul = (combo) => 1 + Math.min(Math.max(0, combo), 60) / 40; // ×1.0 → 60コンボで ×2.5
const BEAT_QUEST_JUDGE_MUL = Object.freeze({ MARVELOUS: 1.1, EXCELLENT: 1, GREAT: 0.7, GOOD: 0.3, BAD: 0, MISS: 0 });
const beatQuestJudgeHit = (j) => j === 'MARVELOUS' || j === 'EXCELLENT' || j === 'GREAT' || j === 'GOOD';
// ノーツがどの子の受け持ちか(0 左・1 中・2 右)。6レーンを2レーンずつ
const beatQuestSlotOfNote = (note, laneCount = typeof RHYTHM_LANE_COUNT === 'number' ? RHYTHM_LANE_COUNT : 6) => {
  if (!note) return 1;
  const sub = Number.isFinite(Number(note.subLane)) ? Number(note.subLane) : Number(note.lane) * 2;
  const w = Number(note.subLaneWidth) > 0 ? Number(note.subLaneWidth) : 2;
  const center = (sub + w / 2) / 2; // レーンの単位
  return Math.max(0, Math.min(BEAT_QUEST_SLOTS - 1, Math.floor(center / (laneCount / BEAT_QUEST_SLOTS))));
};

// 守るノーツの時間を、譜面のノーツの時刻から決める(ノーツのある所に合わせる)
const beatQuestGuardWindows = (times, endMs) => {
  const out = [];
  if (!times.length) return out;
  const first = times[0], rageAt = first + (endMs - first) * BEAT_QUEST_RAGE_AT;
  let t = first + BEAT_QUEST_GUARD_FIRST_MS;
  while (t < endMs - 4000) {
    // t より後で最初のノーツから始める
    const k = times.findIndex((x) => x >= t);
    if (k < 0) break;
    const a = times[k], b = a + BEAT_QUEST_GUARD_LEN_MS;
    const count = times.filter((x) => x >= a && x < b).length;
    if (count >= 3) out.push({ a, b, count });
    t = a + (a >= rageAt ? BEAT_QUEST_GUARD_EVERY_RAGE_MS : BEAT_QUEST_GUARD_EVERY_MS);
  }
  return out;
};

// 戦いの設定(曲を選んだ所で作り、演奏画面へ渡す)。live は演奏の間だけ書き換わる入れ物
const beatQuestBattleConfig = ({ party, boss, chart, difficultyId }) => {
  const notes = chart && Array.isArray(chart.notes) ? chart.notes : [];
  const times = notes.map((n) => Number(n.timeMs)).filter(Number.isFinite).sort((a, b) => a - b);
  const endMs = times.length ? Math.max(...notes.map((n) => Number(n.endTimeMs) || Number(n.timeMs) || 0)) : 0;
  const members = party.members.map(beatQuestMemberStats);
  const partyMax = members.reduce((s, m) => s + m.hp, 0);
  // ボスの体力: ノーツ数 × パーティの平均の攻撃 × 2.2(Lv.1 で上手につなげ続けると曲の終わり近くで倒せる。育てると早くなる)
  const avgAtk = members.reduce((s, m) => s + m.atk, 0) / members.length;
  const bossMax = Math.max(1000, Math.round(times.length * avgAtk * 2.2));
  const guards = beatQuestGuardWindows(times, endMs);
  const rageAt = times.length ? times[0] + (endMs - times[0]) * BEAT_QUEST_RAGE_AT : 0;
  return {
    v: 1, bossId: boss.id, difficultyId, members, partyMax, bossMax, guards, rageAt,
    bossHit: Math.max(1, Math.round(partyMax * boss.atk)), // 守るノーツを1つ落としたときの傷
    chipHit: Math.max(1, Math.round(partyMax * boss.atk * 0.2)), // 攻撃の外で落としたときの小さな傷
    noteCount: times.length,
  };
};

// 演奏の間だけ使う入れ物(演奏画面が作る)。演出は fx に積み、絵の部品が読み出して消す
const beatQuestLiveStart = (cfg) => ({
  bossHp: cfg.bossMax, partyHp: cfg.partyMax, combo: 0, maxCombo: 0, dealt: 0, guarded: 0, guardMissed: 0, hits: 0,
  gauges: cfg.members.map(() => 0), skills: 0, stalled: new Set(), fx: [], seq: 0, ended: false,
});
const beatQuestGuardAt = (cfg, live, ms) => { for (let i = 0; i < cfg.guards.length; i++) { const g = cfg.guards[i]; if (ms >= g.a && ms < g.b) return live.stalled.has(i) ? null : { i, g }; } return null; };
const beatQuestNextGuard = (cfg, live, ms) => { for (let i = 0; i < cfg.guards.length; i++) { const g = cfg.guards[i]; if (g.b > ms && !live.stalled.has(i)) return { i, g }; } return null; };
const beatQuestPush = (live, fx) => { live.seq += 1; live.fx.push({ ...fx, id: live.seq }); if (live.fx.length > 40) live.fx.splice(0, live.fx.length - 40); };

// 1つの判定で戦いを進める。戻り値は演奏画面のライフ(0〜lifeMax)
const beatQuestOnJudge = (cfg, live, note, judgment, ms, lifeMax = typeof RHYTHM_LIFE_MAX === 'number' ? RHYTHM_LIFE_MAX : 1000) => {
  if (!cfg || !live) return lifeMax;
  const hit = beatQuestJudgeHit(judgment);
  const slot = beatQuestSlotOfNote(note);
  const guard = beatQuestGuardAt(cfg, live, ms);
  if (hit) { live.combo += 1; live.hits += 1; live.maxCombo = Math.max(live.maxCombo, live.combo); } else live.combo = 0;
  if (guard) {
    if (hit) { live.guarded += 1; beatQuestPush(live, { k: 'guard', slot }); }
    else { live.guardMissed += 1; live.partyHp = Math.max(0, live.partyHp - cfg.bossHit); beatQuestPush(live, { k: 'hurt', slot, v: cfg.bossHit }); }
  } else if (hit) {
    const m = cfg.members[slot] || cfg.members[0];
    const boss = BEAT_QUEST_BOSS_BY_ID[cfg.bossId];
    const weak = boss && boss.weak === m.el ? BEAT_QUEST_WEAK_MUL : 1;
    const rage = ms >= cfg.rageAt ? 0.85 : 1;
    let v = m.atk * (BEAT_QUEST_JUDGE_MUL[judgment] || 0) * beatQuestComboMul(live.combo) * weak * rage;
    live.gauges[slot] = Math.min(1, live.gauges[slot] + 0.03);
    if (live.gauges[slot] >= 1) {
      // 必殺(ゲージが満ちた子が、次に自分の所を叩いたとき)
      live.gauges[slot] = 0; live.skills += 1;
      if (m.skill === 'heal') { const h = Math.round(cfg.partyMax * 0.25); live.partyHp = Math.min(cfg.partyMax, live.partyHp + h); beatQuestPush(live, { k: 'skill', slot, kind: 'heal', v: h }); }
      else if (m.skill === 'stall') { const ng = beatQuestNextGuard(cfg, live, ms); if (ng) live.stalled.add(ng.i); beatQuestPush(live, { k: 'skill', slot, kind: 'stall' }); }
      else { const big = m.atk * 12 * beatQuestComboMul(live.combo) * weak; v += big; beatQuestPush(live, { k: 'skill', slot, kind: 'blast', v: Math.round(big) }); }
    }
    // 倒した後も「追い討ち」でダメージは伸びる(ランキングは今週のボスへ与えた最大ダメージ・r1211-022 Q5)
    const wasUp = live.bossHp > 0;
    live.bossHp = Math.max(0, live.bossHp - v); live.dealt += v;
    beatQuestPush(live, { k: 'hit', slot, v: Math.max(1, Math.round(v)), weak: weak > 1 });
    if (wasUp && live.bossHp <= 0) beatQuestPush(live, { k: 'down' });
  } else if (!hit) {
    live.partyHp = Math.max(0, live.partyHp - cfg.chipHit);
    beatQuestPush(live, { k: 'chip', slot });
  }
  return Math.max(0, Math.min(lifeMax, Math.round((live.partyHp / Math.max(1, cfg.partyMax)) * lifeMax)));
};

// 戦いの後の経験値: 叩いた数(途中でやめた戦いは、そこまでの分)。倒したら少し足す。3体に同じだけ入る
const beatQuestExpGain = (cfg, live, won) => {
  const hits = live && Number.isFinite(Number(live.hits)) ? Number(live.hits) : 0;
  const base = Math.round(hits * 0.4 + (won ? 60 : 0));
  return cfg.members.map(() => base);
};

// 戦いの結果をまとめる(演奏の結果と live から)
const beatQuestSummarize = (cfg, live, result) => {
  const won = !!live && live.bossHp <= 0 && result && result.cleared !== false;
  const dealt = live ? Math.round(live.dealt) : 0;
  return { bossId: cfg.bossId, difficultyId: cfg.difficultyId, won, dealt, bossMax: cfg.bossMax, guarded: live ? live.guarded : 0, guardMissed: live ? live.guardMissed : 0, skills: live ? live.skills : 0, maxCombo: live ? live.maxCombo : 0, exp: beatQuestExpGain(cfg, live || {}, won) };
};

// ── ビートクエストの曲(2026-12-13 r1213-005 社長「ビートクエスト自体は独自のコンテンツぐらいな意味合いで音楽とかも変えたほうがいい」→ 選択「今ある曲を割り当てる」) ──
// クエストの画面(RHYTHM_QUEST)のあいだ、場面ごとに BGM の曲を替える。鳴らすのは 60-app.jsx の BGM の決め方(bgmKeyForState)で、
//   ほかの画面と同じ playBGM の道(長い曲は区切って鳴らす・音量は BGM の音量)を通る。お話の曲は data/assistants.js の BEAT_QUEST_STORY_BGM
//   home … クエストの画面(今週のボス・編成)と入口 / gear … 装備の画面(付け替え・持ち物・鍛冶場・合成・覚醒・図鑑)。入口と同じ曲なので、行き来しても途切れない /
//   map … 物語の地図・修行の場(第1章の場所を選んでいる間は、39-beat-quest-story-sound.jsx の表が先) /
//   minion … 手下との戦い / mid … エリート・ミミック・修行の場のボス / boss … ボス(話の山場・今週のボス)との戦い(新しい3曲・2026-12-27 社長 r1226-267。物語で初めて戦う時も、技を選ぶ間はこの曲 r1226-275) / moo … ムー / win・lose … 遠征が終わったときの短い曲(1回だけ・r1213-005 追記「一連の流れ」)
//   場面が替わるときは 60-app.jsx が短くフェードしてつなぐ(BEAT_QUEST_BGM_FADE_MS)
const BEAT_QUEST_BGM = Object.freeze({ home: 'bq_harmony_haven', gear: 'bq_harmony_haven', map: 'melo_emerald_rush', minion: 'melo_first_clash', mid: 'melo_titans_march', boss: 'melo_fatebreaker', moo: 'original_boss', win: 'monsuc_win', lose: 'monsuc_lose' });
const BEAT_QUEST_BGM_FADE_MS = 600;
// ムーの3つの姿。曲は前のまま(2026-12-27 社長「ムーはムーの曲を残す」r1226-267)。名前は3つとも同じ「ムー」なので、見た目の印で見分ける
const BEAT_QUEST_MOO_LOOKS = Object.freeze(['BqMoo', 'BqAwakeMoo', 'BqFadingMoo']);
// 戦いの状態から曲の場面を決める(戦いが無ければ null)。何戦目かでは決めず、敵に付いている印だけで分ける
const beatQuestBattleBgmScene = (b) => {
  if (!b) return null;
  // 今週のボスの「4ラウンドが終わった」(time)はダメージ競争の終わりなので勝ちの曲。物語・修行の主の time は倒せなかった = 負けの曲
  const weekly = typeof BEAT_QUEST_TURN_BOSSES !== 'undefined' && BEAT_QUEST_TURN_BOSSES.some((x) => x.id === b.bossId);
  if (b.over && (!b.run || b.run.ended)) return b.over === 'win' || (b.over === 'time' && weekly) ? 'win' : 'lose';
  const kind = b.foe && b.foe.kind;
  if (kind === 'boss') return BEAT_QUEST_MOO_LOOKS.includes(b.foe.look) ? 'moo' : /^bq_train_/.test(b.foe.id || b.bossId || '') ? 'mid' : 'boss';
  return kind === 'elite' || kind === 'mimic' ? 'mid' : 'minion';
};
let beatQuestBgmSceneNow = 'home';
const beatQuestBgmListeners = new Set();
// 曲が替わるきっかけ(場面・地図で選んだ場所・見返している技)を1つの文字にまとめ、替わった時だけ 60-app.jsx の曲の決め方を走り直させる
const beatQuestBgmTag = () => [beatQuestBgmSceneNow, beatQuestMapSpot ? `${beatQuestMapSpot.no}${beatQuestMapSpot.won ? 'w' : ''}` : '', beatQuestViewScene || '', beatQuestStoryGap ? 'gap' : '', beatQuestLookSong || ''].join('|');
const beatQuestBgmTell = () => { const tag = beatQuestBgmTag(); beatQuestBgmListeners.forEach((f) => { try { f(tag); } catch (_) { /* 曲が替わらないだけ */ } }); };
// 戦いの間のお話を閉じてから、次の敵が出るまでのわずかな間。まだ前の(倒した)敵のままなので、前の戦いの曲を鳴らさない(ボスの曲の頭に、手下の曲が一瞬だけ混ざっていた)
let beatQuestStoryGap = false;
const beatQuestSetBgmScene = (scene, over = false) => {
  const k = BEAT_QUEST_BGM[scene] ? scene : 'home', gap = beatQuestStoryGap && over;
  if (beatQuestBgmSceneNow === k && beatQuestStoryGap === gap) return;
  beatQuestBgmSceneNow = k; beatQuestStoryGap = gap; beatQuestBgmTell();
};
const beatQuestBgmKey = () => (beatQuestLookSong ? beatQuestLookSong : beatQuestStoryGap ? BEAT_QUEST_HUSH : beatQuestViewScene ? BEAT_QUEST_BGM[beatQuestViewScene] : (beatQuestBgmSceneNow === 'map' && beatQuestMapBgm()) || BEAT_QUEST_BGM[beatQuestBgmSceneNow] || BEAT_QUEST_BGM.home);


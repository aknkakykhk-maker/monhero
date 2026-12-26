// ===== クリスマスのミステリーノベル「聖夜の名探偵」の進め方(台帳 r1126-022・純粋な計算とデータ) =====
// 画面は 79-screen-xmas-novel.jsx、台本のデータは 79-xmas-novel-script.jsx(tools/novel/xmas-novel-build.js が SCRIPT.md から作る)。
// ここは React・保存・音に触らない(parts-purity-check)。台本の形は docs/progress/xmas-novel/FORMAT.md。
//
// 進み具合(cur)の形: { scene, idx, flags:{f_x:数}, clues:[{n:名前, d:説明}], ans:{問いID:{t:答えた回数, f:一発目で当てたか}}, panel:{人:状態} }
//   scene … 場面ID(C1-2 など) / idx … 場面の rows の何行目を読んでいるか(問いの行のときは、答えるまでそこに止まる)
// 保存(mh_xmas_novel_v1)の形は xmasNovelNormalize を見る。

const XMAS_NOVEL_STORAGE_KEY = 'mh_xmas_novel_v1';
const XMAS_NOVEL_READ_MAX = 15000; // 保存する読んだ行の数の上限(台本の行の数の4倍ほど)

// 届いたゲームの名前(社長 2026-11-26)。シリーズ名・副題は、次のお話でここだけ差し替えて使い回す
const XMAS_NOVEL_GAME = Object.freeze({ series: 'モンヒロ事件簿', title: '呪いのセーブデータ', sub: '十三番目の鐘' });
// ---- 事件ごとの保存 ----
//  1件目(xmas_2026)の保存キーは今までのまま(mh_xmas_novel_*)。2件目からは「mh_case_<事件のid>_*」に分かれる(既読・しおり・結末・道筋・図鑑・案内)。
//  事件の一覧は 79-casebook.jsx の CASEBOOK_CASES。いま開いている事件は openXmasNovel が決める(1度に1つしか開かない)
const XMAS_NOVEL_CASE_FIRST = 'xmas_2026';
let xmasNovelCaseId = XMAS_NOVEL_CASE_FIRST;
// id を省いた時だけ1件目。書き間違えた id は '' を返す(呼ぶ側は開かない。1件目の保存へ書かせない)
const xmasNovelCaseSet = (id) => {
  const next = id === undefined || id === null ? XMAS_NOVEL_CASE_FIRST : id;
  if (typeof next !== 'string' || !/^[a-z0-9_]{1,40}$/.test(next)) return '';
  xmasNovelCaseId = next; return next;
};
const xmasNovelKeyOf = (key, caseId = xmasNovelCaseId) => (caseId === XMAS_NOVEL_CASE_FIRST ? key : String(key).replace(/^mh_xmas_novel_/, `mh_case_${caseId}_`));

// 事件簿は 11/28 10:00 からずっと読める(2026-12-22 社長「事件簿は常設コンテンツへ」)。
//   CLOSE_AT はクリスマスイベントの終わり: 全国ランキングの受付と、読んでいるあいだの3倍(遠征・裏クイック)だけがここで終わる。保存の記録は消さない
const XMAS_NOVEL_OPEN_AT = '2026-11-28T10:00:00+09:00';
const XMAS_NOVEL_CLOSE_AT = '2026-12-31T04:00:00+09:00';
const xmasNovelReadableAt = (nowMs) => Number.isFinite(nowMs) && nowMs >= Date.parse(XMAS_NOVEL_OPEN_AT);
// イベントの期間中か(読めるかどうかには使わない)
const xmasNovelPlayableAt = (nowMs) => {
  const a = Date.parse(XMAS_NOVEL_OPEN_AT); const b = Date.parse(XMAS_NOVEL_CLOSE_AT);
  return Number.isFinite(nowMs) && nowMs >= a && nowMs < b;
};

// 登場人物(パネル・人を選ぶ問い・立ち絵の名前)。並びは SCRIPT.md の D(12人を6人ずつ2段)
//   kind: 'assistant' = 助手(サンタの立ち絵) / 'monster' = 絵が1枚(art) / 'shadow' = 絵がまだ無い(影の立ち絵)
const XMAS_NOVEL_CAST = Object.freeze([
  { id: 'atsu', name: 'あつ', kind: 'assistant' },
  { id: 'myua', name: 'みゅあ', kind: 'assistant' },
  { id: 'sorashido', name: 'ソラシド', kind: 'assistant' },
  { id: 'kiki', name: 'きき', kind: 'assistant' },
  { id: 'momosuke', name: 'ももすけ', kind: 'assistant' },
  { id: 'dra', name: 'ドラ', kind: 'assistant' },
  { id: 'kyuko', name: 'きゅうこ', kind: 'assistant' },
  { id: 'erubin', name: 'えるびん', kind: 'assistant' },
  { id: 'ichika', name: 'イチーカ', kind: 'monster', art: 'images/monsters/snegurochka.png', face: 'images/monster-icons/face/snegurochka.png' },
  { id: 'mochimaru', name: 'もちまる', kind: 'monster', art: 'images/monsters/mocchi.png', face: 'images/monster-icons/face/mocchi.png' },
  // 謎の客2人(2026-11-26 届いた絵・余白だけ切りそろえた。表情は1枚)。顔は、社長が渡した顔の絵からほかの人と同じ寄り具合に切り出した物(r1126-033)
  { id: 'kuroba', name: '黒羽', full: '黒羽 宗一郎', kind: 'guest', art: 'images/story-guests/kuroba_full.webp', face: 'images/story-guests/kuroba_face.webp', tone: '#3b3f4a' },
  { id: 'shirase', name: '白瀬', full: '白瀬 雪絵', kind: 'guest', art: 'images/story-guests/shirase_full.webp', face: 'images/story-guests/shirase_face.webp', tone: '#5a6a86' },
]);
// 話し手だけの人(パネルには出ない)
const XMAS_NOVEL_SPEAKERS_EXTRA = Object.freeze([
  // ワトソンくん(ノートパソコン)。表情差分6枚(r1126-115 追記11①・原本 tools/art-sources/promo/xmas-2026/received/watson/ を加工せず写した物)。
  //   全枚で本体の角度・大きさ・位置が同じなので、表情を替えても絵は動かない。表情の指定が無い・知らない表情は normal
  { id: 'watson', name: 'ワトソンくん', kind: 'laptop', faceArt: Object.freeze({
    normal: 'images/story-guests/watson_normal.webp', // ふつう(表情の指定が無い通常の会話)
    recording: 'images/story-guests/watson_recording.webp', // 記録中(時刻や出来事を記録する)
    alert: 'images/story-guests/watson_alert.webp', // 驚き・警告
    thinking: 'images/story-guests/watson_thinking.webp', // 考え中(記録の照合や推理)
    idea: 'images/story-guests/watson_idea.webp', // ひらめき
    glitch: 'images/story-guests/watson_glitch.webp', // 乱れ(画面の異常・ノイズの場面)
  }) },
  // 灰谷 … もしもの話「仮面のワルツ」の大人の客(絵なし)。影の立ち絵と名札で出す(名前だけの話し手だと文字の窓しか出なかった・r1126-115 追記7④)
  { id: 'haitani', name: '灰谷', kind: 'shadow', tone: '#4a4038' },
  // 白衣の影 … おまけ「かぞえかぞえ装置」の博士。モンサクのイッサ博士の絵を真っ黒の影(sil)にして出し、名前は伏せる(r1126-115 追記26)
  { id: 'issa', name: '白衣の影', kind: 'monster', art: 'images/success/issa-hakase.png', sil: true },
  // 12年前の人(2026-11-29 社長がチャッピーで作った絵。原本 tools/art-sources/promo/xmas-2026/received/past-cast/ の透けの余白だけ切った物・縮小なし)。
  //   台本では名札(n)だけで書かれている。XMAS_NOVEL_PAST_FIGURES の名札の行が「12年前」の背景の場面にあるときだけ、この絵を出す(xmasNovelRowWho)。
  //   幼いきゅうこ(kyuko_child)は早い章の写真の手がかり・人物調書・予告編には使わない(真相が割れる。xmas-novel-check.js の 5 が見張る)
  { id: 'kanon', name: 'カノン', kind: 'guest', past: true, art: 'images/story-guests/kanon_full.webp', face: 'images/story-guests/kanon_face.webp', tone: '#7a4a52' },
  { id: 'kyuko_child', name: '幼いきゅうこ', kind: 'guest', past: true, art: 'images/story-guests/kyuko_child_full.webp', face: 'images/story-guests/kyuko_child_face.webp', tone: '#7a4a52' },
  { id: 'grandfather', name: '祖父', kind: 'guest', past: true, art: 'images/story-guests/grandfather_full.webp', face: 'images/story-guests/grandfather_face.webp', tone: '#5a6a86' },
  { id: 'momosuke_child', name: '幼いももすけ', kind: 'guest', past: true, art: 'images/story-guests/momosuke_child_full.webp', face: 'images/story-guests/momosuke_child_face.webp', tone: '#7a3a3a' },
  // 12年前のイチーカ(r1202-013・2026-12-02 社長がチャッピーで作った絵・received/past-cast/ の透けの余白を切った物・縮小なし)。
  //   泣き顔(crying)の行だけ、胸から上の泣き顔の絵(ichika_child_cry)に替える(XMAS_NOVEL_PAST_FACE_ALT)
  { id: 'ichika_child', name: '幼いイチーカ', kind: 'guest', past: true, art: 'images/story-guests/ichika_child_full.webp', face: 'images/story-guests/ichika_child_face.webp', tone: '#3f8f8a' },
  { id: 'ichika_child_cry', name: '幼いイチーカ', kind: 'guest', past: true, art: 'images/story-guests/ichika_child_face_crying.webp', face: 'images/story-guests/ichika_child_face_crying.webp', tone: '#3f8f8a' },
  { id: 'momosuke_mother', name: 'ももすけの母', kind: 'guest', past: true, art: 'images/story-guests/momosuke_mother_full.webp', face: 'images/story-guests/momosuke_mother_face.webp', tone: '#6a5038' },
]);
// 台本の名札 → 12年前の人の id(名札はそのまま出し、立ち絵だけをこの人の絵にする)
const XMAS_NOVEL_PAST_FIGURES = Object.freeze({ カノン: 'kanon', 幼いきゅうこ: 'kyuko_child', 祖父: 'grandfather', 幼いももすけ: 'momosuke_child', ももすけの母: 'momosuke_mother', 幼いイチーカ: 'ichika_child' });
// 12年前の人の、表情ごとの別の絵(名札 → 人の id → 表情 → 出す人の id)。無い表情はふだんの絵
const XMAS_NOVEL_PAST_FACE_ALT = Object.freeze({ ichika_child: { crying: 'ichika_child_cry' } });
const xmasNovelCastOf = (id) => XMAS_NOVEL_CAST.find((c) => c.id === id) || XMAS_NOVEL_SPEAKERS_EXTRA.find((c) => c.id === id) || null;

// ---- 条件 ----
//  条件のデータ: { any: [ { all: [ { k:'f_kuroba', op:'=', v:1 }, ... ] }, ... ] }(または のどれか・かつ の全部)。null は「いつでも」
//  k は f_* のフラグ、score(いまの読み進めで一発目で当てた数)、clues(手がかりの数)
// ---- 特別なしおり(r1126-115) ----
//  エンドを集めると手に入り、もしもの話の選択肢が開く。持っているかは見たエンド(mh_xmas_novel_v1 の endings)から毎回数える。
//  保存のキーも形も増やさない(⑦)。need: all … 全部見た / some … of のうち n 個 / marks … ほかのしおりを全部持っている
const XMAS_NOVEL_BOOKMARK_ACCUSE = ['END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5', 'END-M6', 'END-M7', 'END-M8', 'END-M9', 'END-K1'];
const XMAS_NOVEL_BOOKMARKS = Object.freeze([
  { id: 'red', name: '紅の栞', color: '紅い', tone: '#9b1c28', need: { all: ['END-G'], some: { of: XMAS_NOVEL_BOOKMARK_ACCUSE, n: 5 } } },
  { id: 'ash', name: '灰の栞', color: '灰色の', tone: '#8a8580', need: { all: ['END-G', 'END-X1', 'END-X2', 'END-X3', 'END-X4', 'END-X5', 'END-X6', 'END-X7', 'END-X8'] } },
  { id: 'green', name: '緑の栞', color: '緑の', tone: '#3f7a52', need: { all: ['END-G', 'END-O', 'END-O2', 'END-O3', 'END-O4'] } },
  { id: 'silver', name: '銀の栞', color: '銀色の', tone: '#c8ccd4', need: { all: ['END-G', 'END-G2', 'END-L1', 'END-L2'] } },
  { id: 'white', name: '白紙の栞', color: '白い', tone: '#eeeae0', need: { marks: ['red', 'ash', 'green', 'silver'] } },
  // ピンクのしおり(2026-11-30 社長): 仮面のワルツの3つの結末を全部見ると手に入り、AR1 の④から「影だけの夜」(arcs/S-kage-dake.md)が開く。白紙の条件には入れない
  { id: 'pink', name: 'ピンクの栞', color: 'ピンクの', tone: '#e48fb0', need: { all: ['END-G', 'END-R1', 'END-R2', 'END-R3'] } },
  // 雪の栞(r1202-013・社長「解放条件があったほうがいい」): 真エンドを見ると挟まり、閉じこもりの夜の終わりに「もう一度、ノートを開く」が出る(arcs/KG-kanon-no-bourei.md)。白紙の条件には入れない
  { id: 'snow', name: '雪の栞', color: '雪色の', tone: '#b9cfe0', need: { all: ['END-G'] }, got: '疑心暗鬼の夜に、新しい選択肢が開いた' },
]);
// 雪の栞の知らせの印(mh_xmas_novel_ghost_notice_v1)を読む・書く関数は、保存に触るので画面側の 79-screen-xmas-novel.jsx に置く(部品の決まり: エンジンは保存を掴まない)
const xmasNovelBookmarkMet = (b, list, owned) => {
  const n = b.need || {};
  if (Array.isArray(n.all) && !n.all.every((e) => list.includes(e))) return false;
  if (n.some && n.some.of.filter((e) => list.includes(e)).length < n.some.n) return false;
  if (Array.isArray(n.marks) && !n.marks.every((m) => owned.includes(m))) return false;
  return true;
};
// 持っているしおりの id の並び(XMAS_NOVEL_BOOKMARKS の順)
const xmasNovelBookmarks = (endings) => {
  const list = Array.isArray(endings) ? endings : [];
  const owned = [];
  XMAS_NOVEL_BOOKMARKS.forEach((b) => { if (xmasNovelBookmarkMet(b, list, owned)) owned.push(b.id); });
  return owned;
};
const xmasNovelBookmarkOf = (id) => XMAS_NOVEL_BOOKMARKS.find((b) => b.id === id) || null;

const xmasNovelValueOf = (k, ctx) => {
  if (k === 'score') return Number(ctx.score) || 0;
  if (k === 'clues') return Array.isArray(ctx.clues) ? ctx.clues.length : 0;
  // end_G … そのエンディングを見たことがあれば 1(エンドヒストリー。おまけの選択肢・r1126-062)
  if (/^end_[A-Z]+\d*$/.test(k)) return Array.isArray(ctx.endings) && ctx.endings.includes(`END-${k.slice(4)}`) ? 1 : 0;
  // bm_red … その特別なしおりを持っていれば 1(見たエンドから毎回数える。保存は増やさない・r1126-115)
  if (/^bm_[a-z]+$/.test(k)) return xmasNovelBookmarks(ctx.endings).includes(k.slice(3)) ? 1 : 0;
  // rd_RW_5a … その場面(RW-5a)を一度でも読んでいれば 1(読んだ印 read「場面ID:行ID」から。別の編の途中まで読んだ、の条件・r1126-115)
  if (/^rd_[A-Za-z0-9_]+$/.test(k)) { const sc = `${k.slice(3).replace(/_/g, '-')}:`; return Array.isArray(ctx.read) && ctx.read.some((m) => typeof m === 'string' && m.startsWith(sc)) ? 1 : 0; }
  // acc_kiki … いちばんあとの「人を選ぶ」推理で、その人を選んでいれば 1(台詞の {犯人にした人} と同じ人。END-B で消えた人が後で話さないように・r1129 通し点検)
  if (/^acc_[a-z]+$/.test(k)) return ctx.acc === k.slice(4) ? 1 : 0;
  // cl_ねじ巻きの鼻歌 … いまの読み進めの手がかり帳に、その名前の手がかりがあれば 1(拾い損ねた手がかりで解決の台詞が言い切らないように・r1129 通し点検)
  if (/^cl_./.test(k)) return Array.isArray(ctx.clues) && ctx.clues.some((c) => c && c.n === k.slice(3)) ? 1 : 0;
  const v = ctx.flags ? ctx.flags[k] : undefined;
  return Number.isFinite(v) ? v : 0;
};
const xmasNovelTest = (atom, ctx) => {
  if (!atom || typeof atom.k !== 'string') return true;
  const a = xmasNovelValueOf(atom.k, ctx);
  const b = Number(atom.v) || 0;
  switch (atom.op) {
    case '>=': return a >= b;
    case '<=': return a <= b;
    case '>': return a > b;
    case '<': return a < b;
    case '!=': return a !== b;
    default: return a === b;
  }
};
const xmasNovelCondOk = (cond, ctx) => {
  if (!cond || !Array.isArray(cond.any) || !cond.any.length) return true;
  return cond.any.some((g) => !g || !Array.isArray(g.all) || g.all.every((atom) => xmasNovelTest(atom, ctx)));
};

// ---- 台本を引く ----
const xmasNovelScenes = (script) => (script && Array.isArray(script.scenes) ? script.scenes : []);
const xmasNovelSceneById = (script, id) => xmasNovelScenes(script).find((s) => s.id === id) || null;
const xmasNovelIsEnding = (scene) => !!(scene && scene.ending);
// 場面IDの「仲間」: C3-1a と C3-1b は C3-1 の仲間(同じ所で分かれる場面)
// C11-N と C11-Nm(主役の探偵の版・r1126-115 追記19 の M7)も仲間。大文字の場面IDの後ろの小文字1字
const xmasNovelSceneBase = (id) => String(id || '').replace(/^(C\d+-(?:\d+|[A-Z]+\d*))[a-z]$/, '$1');

// ---- 一発目の成績 ----
//  問いのまとまり(group)ごとに、まとまりの問いが全部「一発目で当てた」なら1。最後の問いは1段目と2段目で1つ(group 'final')
// 台本ごとに1度だけ数えて覚える(台本は読み込んだあと変わらない。前は1行進むたびに全部の場面を数え直していて、分かれ道を全部たどる検査が CI で600秒を超えた・2026-12-22)
const XMAS_NOVEL_SCORE_GROUPS = new WeakMap();
const xmasNovelScoreGroups = (script) => {
  const known = script && XMAS_NOVEL_SCORE_GROUPS.get(script);
  if (known) return known;
  const groups = [];
  xmasNovelScenes(script).forEach((s) => (s.rows || []).forEach((r) => {
    if (r && r.t === 'q' && r.score) {
      const g = r.group || r.id;
      let hit = groups.find((x) => x.id === g);
      if (!hit) { hit = { id: g, qs: [] }; groups.push(hit); }
      hit.qs.push(r.id);
    }
  }));
  if (script && typeof script === 'object') XMAS_NOVEL_SCORE_GROUPS.set(script, groups);
  return groups;
};
// ans … { 問いID: { f: true/false } } の形(進み具合の ans でも、保存の first でも同じ形で数える)
const xmasNovelScoreOf = (script, ans) => {
  const a = ans && typeof ans === 'object' ? ans : {};
  return xmasNovelScoreGroups(script).filter((g) => g.qs.every((q) => a[q] && a[q].f === true)).length;
};
const xmasNovelCtx = (script, cur, endings, read) => ({ read: Array.isArray(read) ? read : [], flags: (cur && cur.flags) || {}, clues: (cur && cur.clues) || [], score: xmasNovelScoreOf(script, cur && cur.ans), endings: Array.isArray(endings) ? endings : [],
  // acc … 名指しで選んだ人(条件 acc_◯◯ を見る時だけ数える。保存は増やさない)
  get acc() { return xmasNovelAccusedOf(script, cur); } });

// 場面へ入る: id の場面の条件が合わなければ、同じ仲間(C3-1a→C3-1b)で条件の合う場面へ。どれも合わなければ null
const xmasNovelResolveScene = (script, id, ctx) => {
  const scenes = xmasNovelScenes(script);
  const first = scenes.find((s) => s.id === id);
  // 行き先でだけ入る場面(C11-N など)に、主役の探偵の版(C11-Nm・条件 f_DET=1)があれば、そちらへ(r1126-115 M7)
  if (first && first.jumpOnly) {
    const det = scenes.find((s) => s.id !== id && xmasNovelSceneBase(s.id) === xmasNovelSceneBase(id) && xmasNovelCondUses(s.cond, 'f_DET') && xmasNovelCondOk(s.cond, ctx));
    if (det) return det;
  }
  if (first && (first.jumpOnly || xmasNovelCondOk(first.cond, ctx))) return first; // 行き先でだけ入る場面は、名指しされたら入る
  const base = xmasNovelSceneBase(id);
  // 名指しされた場面に、分かれた仲間(C3-1a と C3-1b)が無ければ、条件に関係なく入る(問いの行き先 END-B など)
  if (first && !scenes.some((s) => s.id !== id && xmasNovelSceneBase(s.id) === base)) return first;
  const sib = scenes.find((s) => xmasNovelSceneBase(s.id) === base && s.id !== id && xmasNovelCondOk(s.cond, ctx));
  if (sib) return sib;
  // 主役の探偵(f_DET)の版がまだ無い場面は、本編の場面へ(書きかけの編で道が切れない・r1126-115 追記19)
  if (first && xmasNovelDetFallback(first, ctx)) return first;
  return null;
};
// ---- 主役の探偵(r1126-115 追記19) ----
//  f_DET … その周の推理を引っ張る助手。0(無い) = あつ/ソラシド(A1 の派)・1 = みゅあ・2 = きき・3 = えるびん。
//  進み具合の flags に入るだけ(保存の形は変えない・xmasNovelNormalizeCur の /^f_\w+$/ で残る)。第1章 A1 でも、途中の選択でも書ける。
//  本編の場面に「条件: f_DET=0」を付け、同じ場面ID + 小文字1字の仲間(C8-1m など)に「条件: f_DET=1」を付けると、その助手の版へ入る。
//  問いの返しは `Q2a-ok[f_DET=1]` のように条件を付けると、条件が合う時はその返しだけに替わる(合わない時は条件の無い返し)
const XMAS_NOVEL_DETECTIVES = Object.freeze([
  { v: 1, w: 'myua', name: 'みゅあ', letter: 'm' },
  { v: 2, w: 'kiki', name: 'きき', letter: 'k' },
  { v: 3, w: 'erubin', name: 'えるびん', letter: 'e' },
]);
const xmasNovelDetectiveOf = (cur) => {
  const v = cur && cur.flags && Number.isFinite(cur.flags.f_DET) ? cur.flags.f_DET : 0;
  return XMAS_NOVEL_DETECTIVES.find((d) => d.v === v) || null;
};
const xmasNovelCondUses = (cond, k) => !!(cond && Array.isArray(cond.any) && cond.any.some((g) => g && Array.isArray(g.all) && g.all.some((a) => a && a.k === k)));
// 条件に f_DET があって外れた場面が、f_DET を 0 にすれば入れるなら true(その助手の版が無い時に本編へ戻す)
const xmasNovelDetFallback = (scene, ctx) => {
  if (!scene || !xmasNovelCondUses(scene.cond, 'f_DET') || !ctx || !ctx.flags || !ctx.flags.f_DET) return false;
  return xmasNovelCondOk(scene.cond, { ...ctx, flags: { ...ctx.flags, f_DET: 0 } });
};
// 場面の次: 見出しの「次」→ それが無ければ台本の並びで次の、条件の合う場面(エンディングの場面へは並びでは入らない)。
//   次: END(または最後の場面のあと)… 条件の合う最初のエンディングへ
const xmasNovelNextScene = (script, scene, ctx) => {
  const scenes = xmasNovelScenes(script);
  if (!scene) return null;
  if (xmasNovelIsEnding(scene)) return null;
  const toEnding = () => scenes.find((s) => xmasNovelIsEnding(s) && s.cond && xmasNovelCondOk(s.cond, ctx))
    || scenes.find((s) => xmasNovelIsEnding(s) && !s.cond) || null;
  if (scene.next === 'END') return toEnding();
  if (scene.next) {
    const byScene = xmasNovelResolveScene(script, scene.next, ctx);
    if (byScene) return byScene;
  }
  // 過去編(真グッドのあとに「章から」で読む章)は、最後の場面で終わり(エンディングへは進まない・起動画面へ戻る)
  if (scene.past) return null;
  const i = scenes.findIndex((s) => s.id === scene.id);
  const base = xmasNovelSceneBase(scene.id);
  for (let j = i + 1; j < scenes.length; j += 1) {
    const s = scenes[j];
    if (xmasNovelIsEnding(s)) break;
    if (s.jumpOnly) continue; // 問いの行き先でだけ入る場面(C7-A など)は、並びでは入らない
    if (xmasNovelSceneBase(s.id) === base && s.id !== scene.id) continue; // 自分の仲間(分かれた別の側)は飛ばす
    if (xmasNovelCondOk(s.cond, ctx)) return s;
    // 主役の探偵の版(C8-1m など)は台本のうしろの編にあるので、並びの順ではなく、ここで仲間から引く(r1126-115 追記19)
    if (xmasNovelCondUses(s.cond, 'f_DET')) { const v = xmasNovelResolveScene(script, s.id, ctx); if (v) return v; }
  }
  return toEnding();
};
// 行IDのある場所(行き先が問いの行のとき: 「選び直す」で Q7a へ)
const xmasNovelFindRow = (script, rowId) => {
  for (const s of xmasNovelScenes(script)) {
    const idx = (s.rows || []).findIndex((r) => r && r.id === rowId);
    if (idx >= 0) return { scene: s, idx };
  }
  return null;
};

// ---- 進み具合 ----
const xmasNovelFreshCur = (script) => {
  const ctx = { flags: {}, clues: [], score: 0 };
  const first = xmasNovelScenes(script).find((s) => !xmasNovelIsEnding(s) && xmasNovelCondOk(s.cond, ctx));
  return { scene: first ? first.id : null, idx: 0, flags: {}, clues: [], ans: {}, panel: {} };
};
// 行き先(場面ID・行ID・END)へ飛ぶ。返り値は新しい cur(場所だけ変わる)
// seen … { endings, read }(省略可)。飛び先の場面の条件(end_G / bm_red / rd_*)に使う(保存は読むだけ・r1126-115。省略すると今までどおり)
const xmasNovelJump = (script, cur, to, seen) => {
  const ctx = xmasNovelCtx(script, cur, seen && seen.endings, seen && seen.read);
  if (to === 'END') {
    const s = xmasNovelNextScene(script, { id: '__', next: 'END' }, ctx);
    return s ? { ...cur, scene: s.id, idx: 0 } : cur;
  }
  const s = xmasNovelResolveScene(script, to, ctx);
  if (s) return { ...cur, scene: s.id, idx: 0 };
  const row = xmasNovelFindRow(script, to);
  if (row) return { ...cur, scene: row.scene.id, idx: row.idx };
  return cur;
};
// 主人公の名札(2026-12-02・亡霊ルートの「きゅうこへの切り替え」)。台本の〔主人公:きゅうこ〕は行の pov('kyuko')、〔主人公:主役〕は pov ''(A1 で選んだ主役へ戻す)。
//   周のフラグ f_pov に下の並びの番号で持つ(0 = 主役)。フラグなので、続きから・選択肢へ戻る・はじめからでも、ほかの状態と一緒に戻る。
//   番号を保存しているので、並びは後ろへ足すだけ(途中に入れない・消さない)。pov の無い台本では f_pov は書かれず、今までどおり
const XMAS_NOVEL_POV_IDS = Object.freeze(['', 'kyuko']);
const xmasNovelLeadOf = (flags) => (flags && flags.f_A1 === 2 ? 'sorashido' : 'atsu');
const xmasNovelPovOf = (flags) => { const v = flags && Number.isFinite(flags.f_pov) ? flags.f_pov : 0; return XMAS_NOVEL_POV_IDS[v] || ''; };
//  いまの主人公(人の id)。切り替えが無ければ A1 で選んだ主役
const xmasNovelPovWho = (flags) => xmasNovelPovOf(flags) || xmasNovelLeadOf(flags);
// 行の効き目(読んだ瞬間に起きること): 手がかりをためる・フラグを書く・主人公を替える
const xmasNovelApplyRow = (curIn, row) => {
  if (!row) return curIn;
  let cur = curIn;
  if (typeof row.pov === 'string' && (row.t === 'line' || row.t === 'band')) {
    const i = XMAS_NOVEL_POV_IDS.indexOf(row.pov);
    if (i >= 0) cur = { ...cur, flags: { ...(cur.flags || {}), f_pov: i } };
  }
  if (row.t === 'clue' && row.clue) {
    const list = Array.isArray(cur.clues) ? cur.clues : [];
    const at = list.findIndex((c) => c.n === row.clue);
    if (at < 0) return { ...cur, clues: [...list, { n: row.clue, d: row.x || '' }] };
    if (!row.add) return cur;
    const d = list[at].d && row.x && !list[at].d.includes(row.x) ? `${list[at].d}\n${row.x}` : (list[at].d || row.x || '');
    return { ...cur, clues: list.map((c, i) => (i === at ? { ...c, d } : c)) };
  }
  if (row.t === 'flag' && Array.isArray(row.set)) return { ...cur, flags: xmasNovelSetFlags(cur.flags, row.set) };
  if (row.t === 'panel') return { ...cur, panel: xmasNovelPanelApply(cur.panel, row) };
  return cur;
};
// ---- 登場人物パネル(話の進みで積み上げる) ----
//  状態: '' ふつう / 'missing' 行方不明のはんこ / 'hurt' けがの札 / 'dead' 暗いパネルと赤いバツ / 'santa' 暗いパネルと黒いサンタの判(バッドエンド)
//  行の ops(人ごとの変わり方)と stamp(1 = まだ暗くない人を1人・'all' = のこった人みんなに黒いサンタの判)
const XMAS_NOVEL_PANEL_STATES = Object.freeze(['missing', 'hurt', 'dead', 'santa']);
const xmasNovelPanelApply = (panel, row) => {
  const next = { ...(panel || {}) };
  (row.ops || []).forEach((o) => {
    if (!o || !xmasNovelCastOf(o.id)) return;
    if (o.st === 'normal') delete next[o.id]; else if (XMAS_NOVEL_PANEL_STATES.includes(o.st)) next[o.id] = o.st;
  });
  const alive = () => XMAS_NOVEL_CAST.filter((c) => next[c.id] !== 'dead' && next[c.id] !== 'santa');
  if (row.stamp === 'all') alive().forEach((c) => { next[c.id] = 'santa'; });
  else if (row.stamp === 1) { const c = alive()[0]; if (c) next[c.id] = 'santa'; }
  return next;
};
// その行でパネルが変わった人(画面で目立たせる)
const xmasNovelPanelChanged = (before, after) => XMAS_NOVEL_CAST.map((c) => c.id).filter((id) => (before || {})[id] !== (after || {})[id]);
// ---- 登場人物の一覧を、いまいる場所から求め直す(2026-12-01 社長「残りのメンバーの表示の仕組みってどうなってんの？作りからしておかしいよね？」→ 作りから直す・r1201-018) ----
//  前は、通った panel 行を cur.panel に積み上げて表示していた。結末の死・地図の跳び・章からの読み直し・名簿の並びの判で、
//  物語と違う人が暗くなった。今は「場面の入口で誰がどの状態か」の表を台本の panel 行と場面のつながりから一度だけ求め、
//  表示はいつも「入口の状態 + その場面でいまの行までの panel 行」で出す。cur.panel は保存の形のため持ち歩くが、表示には使わない。
//  ・表は、物語の頭から、場面の「次」・問いの行き先・返しの行き先をたどって作る。結末から出る道(「選び直す」で問いへ戻る)はたどらない
//    (戻った先は問いの時点の状態なので、結末の死を持ち帰らない)
//  ・panel 行の条件に使うフラグ(いまは f_A1: あつ派/ソラシド派)ごとに別の表を持つ
//  ・同じ場面に違う状態で入れる所(END-A・END-X16)は、その先に panel 行が無いので表示に出ない(検査 xmas-novel-cast-check.js が見張る)
const xmasNovelCastCache = new WeakMap();
// panel 行の条件に使うフラグと、その値の組(f_A1: [1, 2] など)
const xmasNovelCastKeys = (script) => {
  const vals = {};
  xmasNovelScenes(script).forEach((s) => (s.rows || []).forEach((r) => {
    if (!r || r.t !== 'panel' || !r.c || !Array.isArray(r.c.any)) return;
    r.c.any.forEach((g) => (g && Array.isArray(g.all) ? g.all : []).forEach((a) => { if (a && /^f_\w+$/.test(a.k) && Number.isFinite(a.v)) (vals[a.k] = vals[a.k] || new Set()).add(a.v); }));
  }));
  const keys = Object.keys(vals).sort();
  let combos = [{}];
  keys.forEach((k) => { combos = combos.flatMap((c) => [...vals[k]].sort((x, y) => x - y).map((v) => ({ ...c, [k]: v }))); });
  return { keys, combos };
};
const xmasNovelCastVariant = (keys, flags) => keys.map((k) => `${k}=${flags && Number.isFinite(flags[k]) ? flags[k] : 0}`).join('&');
const xmasNovelCastStateKey = (st) => XMAS_NOVEL_CAST.map((c) => (st && st[c.id]) || '').join(',');
// panel 行の ops だけを当てる(判 stamp は、名指しした人が分かる時に xmasNovelCastAt で当てる)
//   古い書き方(missing / hurt / dead に人を並べる行)も、同じ ops として当てる
const xmasNovelCastOps = (st, row) => {
  const old = [['missing', row.missing], ['hurt', row.hurt], ['dead', row.dead]].flatMap(([k, ids]) => (Array.isArray(ids) ? ids.map((id) => ({ id, st: k })) : []));
  return xmasNovelPanelApply(st, { ops: [...(row.ops || []), ...old] });
};
// 行き先(場面ID・行ID)の、入りうる場所。場面IDなら同じ仲間(C3-1a / C8-1m など)も全部
const xmasNovelCastTargets = (script, to) => {
  if (!to || to === 'END') return [];
  const scenes = xmasNovelScenes(script);
  if (scenes.some((s) => s.id === to)) { const b = xmasNovelSceneBase(to); return scenes.filter((s) => s.id === to || xmasNovelSceneBase(s.id) === b).map((s) => ({ scene: s.id, idx: 0 })); }
  const r = xmasNovelFindRow(script, to);
  return r ? [{ scene: r.scene.id, idx: r.idx }] : [];
};
// 場面の終わりの次(「次」が無い時は台本の並びで、条件の付いた場面は条件の無い場面まで全部)
const xmasNovelCastNext = (script, scene) => {
  if (!scene || xmasNovelIsEnding(scene) || scene.past) return [];
  if (scene.next && scene.next !== 'END') { const t = xmasNovelCastTargets(script, scene.next); if (t.length) return t; }
  const scenes = xmasNovelScenes(script);
  const i = scenes.findIndex((s) => s.id === scene.id);
  const base = xmasNovelSceneBase(scene.id);
  const out = [];
  for (let j = i + 1; j < scenes.length; j += 1) {
    const s = scenes[j];
    if (xmasNovelIsEnding(s)) break;
    if (s.jumpOnly || xmasNovelSceneBase(s.id) === base) continue;
    out.push({ scene: s.id, idx: 0 });
    if (!s.cond) break;
  }
  return out;
};
// 表: { keys, at: { 場面ID: { 派: 入口の状態 | null(違う状態で入れる) } }, rows: { "場面ID#行": { 派: [状態…] } }(行の途中へ入る所・検査用) }
const xmasNovelCastTable = (script) => {
  if (!script || typeof script !== 'object') return { keys: [], at: {}, rows: {} };
  if (xmasNovelCastCache.has(script)) return xmasNovelCastCache.get(script);
  const scenes = xmasNovelScenes(script);
  const byId = new Map(scenes.map((s) => [s.id, s]));
  const { keys, combos } = xmasNovelCastKeys(script);
  const at = {}; const rows = {};
  const seen = new Set(); const work = [];
  const push = (scene, idx, st, flags, v) => {
    const k = `${scene}#${idx}#${v}#${xmasNovelCastStateKey(st)}`;
    if (seen.has(k)) return;
    seen.add(k); work.push({ scene, idx, st, flags, v });
  };
  const first = scenes.find((s) => !xmasNovelIsEnding(s) && !s.cond);
  if (first) combos.forEach((f) => push(first.id, 0, {}, f, xmasNovelCastVariant(keys, f)));
  for (let guard = 0; work.length && guard < 200000; guard += 1) {
    const { scene: sid, idx, st: st0, flags, v } = work.pop();
    const sc = byId.get(sid);
    if (!sc) continue;
    const slot = idx === 0 ? (at[sid] = at[sid] || {}) : (rows[`${sid}#${idx}`] = rows[`${sid}#${idx}`] || {});
    if (idx === 0) { const was = slot[v]; slot[v] = was === undefined ? st0 : (was && xmasNovelCastStateKey(was) === xmasNovelCastStateKey(st0) ? was : null); }
    else (slot[v] = slot[v] || []).push(st0);
    const ending = xmasNovelIsEnding(sc);
    let st = st0; let through = true;
    const list = sc.rows || [];
    for (let i = idx; i < list.length; i += 1) {
      const r = list[i];
      if (!r) continue;
      if (r.t === 'panel' && xmasNovelCondOk(r.c, { flags })) st = xmasNovelCastOps(st, r);
      if (ending) continue; // 結末から出る道(選び直す)はたどらない
      const tos = [];
      if (r.to) tos.push(r.to);
      if (r.t === 'q') {
        (r.options || []).forEach((o) => { if (o && o.to) tos.push(o.to); });
        Object.keys(r.replies || {}).forEach((k) => (r.replies[k] || []).forEach((x) => { if (x && x.to) tos.push(x.to); }));
        Object.keys(r.route || {}).forEach((k) => tos.push(r.route[k]));
      }
      tos.forEach((t) => xmasNovelCastTargets(script, t).forEach((p) => push(p.scene, p.idx, st, flags, v)));
      if (r.to && r.t !== 'q') { through = false; break; }
    }
    if (through && !ending) xmasNovelCastNext(script, sc).forEach((p) => push(p.scene, p.idx, st, flags, v));
  }
  const out = { keys, at, rows };
  xmasNovelCastCache.set(script, out);
  return out;
};
// 黒いサンタの判(stamp)が付く人。名簿の並びではなく、台本の文のとおり(r1201-018)。
//   'acc' … 推理で名指しした人(その夜、封じた部屋から消える) / 人のid … その人 / null … 文が誰とも言わない(判は付けない・窓口に確認中)
//   名指しした人が別の行の人と同じ・もう暗い人のときは、その行では誰にも付けない。stamp 'all' は、のこった人みんな
const XMAS_NOVEL_STAMP_WHO = Object.freeze({
  'B-6': 'acc', // 名前を書いた扉の部屋が空っぽ(犯人にした人の姿が無い)
  'B-8': 'kiki', // ききの見張りのノートが途中で止まる(ききを名指しした時は「見張りの椅子が1つ空」で誰か書かない)
  'B-10': 'dra', // 台所の床にドラの帽子と割れたカップ
  'B-11e': 'ichika', // 開かずの部屋でイチーカの悲鳴(イチーカを名指しした時は「2階の奥」で誰か書かない)
  'B-11g': null, // 割れたノートパソコン(ワトソンくん・一覧に居ない)/ 探偵の帽子(持ち主を書かない)
});
const xmasNovelStampWho = (script, cur, row) => {
  if (!row || !row.stamp || row.stamp === 'all') return null;
  const who = Object.prototype.hasOwnProperty.call(XMAS_NOVEL_STAMP_WHO, row.id) ? XMAS_NOVEL_STAMP_WHO[row.id] : null;
  if (who === 'acc') return xmasNovelAccusedOf(script, cur);
  if (!who) return null;
  // 名指しした人の行で、もうその人に判が付いている(ききを名指し → B-8 の文は誰とも言わない)
  if (who === xmasNovelAccusedOf(script, cur)) return null;
  return who;
};
const xmasNovelCastStamp = (script, cur, st, row) => {
  if (!row || !row.stamp) return st;
  const dark = (id) => st[id] === 'dead' || st[id] === 'santa';
  if (row.stamp === 'all') { const next = { ...st }; XMAS_NOVEL_CAST.forEach((c) => { if (!dark(c.id)) next[c.id] = 'santa'; }); return next; }
  const who = xmasNovelStampWho(script, cur, row);
  return who && xmasNovelCastOf(who) && XMAS_NOVEL_CAST.some((c) => c.id === who) && !dark(who) ? { ...st, [who]: 'santa' } : st;
};
// いまの場所(cur.scene と cur.idx)での登場人物の状態。opts.before … いまの行を当てる前(その行で変わった人を出すのに使う)
const xmasNovelCastAt = (script, cur, opts = {}) => {
  const sc = cur ? xmasNovelSceneById(script, cur.scene) : null;
  if (!sc) return {};
  const t = xmasNovelCastTable(script);
  const flags = (cur && cur.flags) || {};
  const slot = t.at[sc.id] || {};
  let st = slot[xmasNovelCastVariant(t.keys, flags)];
  if (st === undefined) { const vs = Object.values(slot); st = vs.length && vs.every((x) => x && xmasNovelCastStateKey(x) === xmasNovelCastStateKey(vs[0])) ? vs[0] : {}; } // 派を選ぶ前(f_A1 が無い)は、派で違わない時だけ
  st = { ...(st || {}) };
  const idx = Math.max(0, Number(cur.idx) || 0);
  const list = sc.rows || [];
  const end = Math.min(list.length - 1, opts.before ? idx - 1 : idx);
  const ctx = { flags };
  for (let i = 0; i <= end; i += 1) {
    const r = list[i];
    if (!r || r.t !== 'panel' || !xmasNovelCondOk(r.c, ctx)) continue;
    st = xmasNovelCastStamp(script, cur, xmasNovelCastOps(st, r), r);
  }
  return st;
};
const xmasNovelSetFlags = (flags, sets) => {
  const next = { ...(flags || {}) };
  (sets || []).forEach((s) => {
    if (!s || typeof s.k !== 'string') return;
    const v = Number(s.v) || 0;
    const was = Number.isFinite(next[s.k]) ? next[s.k] : 0;
    next[s.k] = s.op === '+=' ? was + v : s.op === '-=' ? was - v : v;
  });
  return next;
};
// いまの場所から、条件の合う次の行へ(idx が今の行を指していれば、その次から探す)。
//   返り値 { cur, row, scene, ending, chapterChanged }。row=null で ending があれば、そのエンディングの終わり
//   seen … { endings, read }(省略可)。行・場面の条件の end_G / bm_red / rd_* に使う(保存は読むだけ・r1126-115。省略すると今までどおり「何も見ていない」)
const xmasNovelSeenOf = (save) => ({ endings: (save && Array.isArray(save.endings)) ? save.endings : [], read: (save && Array.isArray(save.read)) ? save.read : [] });
// 結末の題(1行目の帯「十三番目の鐘 エンディング「…」」)は、本文の前には出さず、締めの「—— おしまい」の行で余韻のあとに出す(社長「最後に出るほうが臨場感ある」)。
//   台本の文と行の位置はそのまま(続きの位置・読んだ印がずれない)。1行目は進めるときに飛ばし、締めの行で画面が題を出す
const XMAS_NOVEL_END_TITLE_RE = /エンディング「/;
const xmasNovelEndTitleRow = (scene) => {
  const r = scene && xmasNovelIsEnding(scene) && Array.isArray(scene.rows) ? scene.rows[0] : null;
  return r && r.t === 'band' && XMAS_NOVEL_END_TITLE_RE.test(String(r.x || '')) ? r : null;
};
const xmasNovelIsEndCloseRow = (scene, row) => {
  if (!row || row.t !== 'band' || !/おしまい/.test(String(row.x || '')) || !xmasNovelEndTitleRow(scene)) return false;
  const rows = scene.rows || [];
  return rows[rows.length - 1] === row;
};
const xmasNovelSettle = (script, cur, seen) => {
  let c = cur;
  for (let guard = 0; guard < 4000; guard += 1) {
    const scene = xmasNovelSceneById(script, c.scene);
    if (!scene) return { cur: c, row: null, scene: null, ending: null };
    const rows = scene.rows || [];
    const ctx = xmasNovelCtx(script, c, seen && seen.endings, seen && seen.read);
    let i = Math.max(0, Number(c.idx) || 0);
    const endTitle = xmasNovelEndTitleRow(scene);
    while (i < rows.length && (!xmasNovelCondOk(rows[i] && rows[i].c, ctx) || (endTitle && rows[i] === endTitle))) i += 1;
    if (i < rows.length) return { cur: { ...c, idx: i }, row: rows[i], scene, ending: null };
    // エンディングの場面のあと、「次」が場面(カーテンコール)ならそこへ続け、終わったところでエンディングの札を出す
    if (xmasNovelIsEnding(scene) || c.end) {
      const endScene = xmasNovelIsEnding(scene) ? scene : xmasNovelSceneById(script, c.end);
      const follow = scene.next && scene.next !== 'END' ? xmasNovelResolveScene(script, scene.next, ctx) : null;
      if (follow && follow.id !== scene.id && !xmasNovelIsEnding(follow)) { c = { ...c, scene: follow.id, idx: 0, end: endScene ? endScene.id : c.end }; continue; }
      const { end, ...rest } = c;
      return { cur: { ...rest, idx: rows.length }, row: null, scene: endScene || scene, ending: endScene ? endScene.ending : null };
    }
    const next = xmasNovelNextScene(script, scene, ctx);
    if (!next) return { cur: { ...c, idx: rows.length }, row: null, scene, ending: null };
    c = { ...c, scene: next.id, idx: 0 };
  }
  return { cur: c, row: null, scene: null, ending: null };
};
// 1行すすめる(問いの行では使わない。問いは xmasNovelAnswer)
const xmasNovelStep = (script, cur, seen) => xmasNovelSettle(script, { ...cur, idx: (Number(cur.idx) || 0) + 1 }, seen);

// ---- 問いに答える ----
//  pick … 突きつけ: 手がかりの名前 / 人を選ぶ: 人のid / 行動: 選択肢の番号(0から)
//  返り値 { cur, ok, replies:[行], then:'retry'|'next'|{to} }。replies を読ませたあと then のとおりに進める
//  条件の付いた返し(`Q2a-ok[f_DET=1]`・主役の探偵の言い方)は、条件が合えばその返しだけに替わり、合わなければ条件の無い返しを使う(r1126-115 追記19)
const xmasNovelPickReplies = (q, key, ctx) => {
  const list = q.replies && Array.isArray(q.replies[key]) ? q.replies[key] : [];
  if (!list.some((r) => r && r.c)) return list;
  const alt = ctx ? list.filter((r) => r && r.c && xmasNovelCondOk(r.c, ctx)) : [];
  return alt.length ? alt : list.filter((r) => !(r && r.c));
};
// endings … 見たエンディングの一覧(おまけの選択肢など end_G の条件に使う)
const xmasNovelAnswer = (script, cur, q, pick, endings, read) => {
  if (!q || q.t !== 'q') return { cur, ok: false, replies: [], then: 'next' };
  const rc = xmasNovelCtx(script, cur, endings, read); // 返しの条件(主役の探偵など)を見る
  const was = (cur.ans && cur.ans[q.id]) || null;
  const tries = (was ? was.t : 0) + 1;
  // やり直しのない推理(1回目・2回目の推理): 選んだら、その答えの行き先へ(返しは正解の -ok か、選んだ人の返しだけ)
  if (q.once) {
    const key = q.kind === 'action' ? `o${pick}` : String(pick);
    const ok = Array.isArray(q.answer) && q.answer.includes(pick);
    const route = q.route || {};
    const to = route[key] || route['*'] || null;
    const next = { ...cur, ans: { ...(cur.ans || {}), [q.id]: { t: tries, f: was ? was.f === true : ok, w: (was && was.w ? was.w : 0) + (ok ? 0 : 1), done: true, pick } } };
    if (q.kind === 'action') next.flags = { ...(cur.flags || {}), [`f_${q.id}`]: pick + 1 };
    const replies = ok && xmasNovelPickReplies(q, 'ok', rc).length ? xmasNovelPickReplies(q, 'ok', rc) : xmasNovelPickReplies(q, q.kind === 'action' ? String(pick + 1) : String(pick), rc);
    const rto = xmasNovelRepliesTo(replies);
    return { cur: next, ok, replies, then: rto ? { to: rto } : to ? { to } : 'next' };
  }
  if (q.kind === 'action') {
    const ctx = xmasNovelCtx(script, cur, endings, read);
    const opts = xmasNovelOptionsOf(q, ctx);
    const opt = opts.find((o) => o.i === pick) || null;
    if (!opt) return { cur, ok: false, replies: [], then: 'retry' };
    // 選んだ番号は f_<問いID> にも残す(A1 の1つめ/2つめ = あつ派/ソラシド派の行 a / s)
    const next = { ...cur, flags: { ...xmasNovelSetFlags(cur.flags, opt.set), [`f_${q.id}`]: opt.i + 1 }, ans: { ...(cur.ans || {}), [q.id]: { t: tries, f: true, pick: opt.i } } };
    const replies = xmasNovelPickReplies(q, String(opt.i + 1), xmasNovelCtx(script, next, endings, read)); // 選んだ時に書いたフラグ(f_DET など)で返しを選ぶ
    const lastTo = xmasNovelRepliesTo(replies);
    return { cur: next, ok: true, replies, then: opt.to ? { to: opt.to } : lastTo ? { to: lastTo } : 'next' };
  }
  const answers = Array.isArray(q.answer) ? q.answer : [];
  const ok = answers.includes(pick);
  const firstOk = was ? was.f === true : ok;
  let flags = cur.flags;
  if (!was && q.first) flags = { ...(flags || {}), [q.first]: ok ? 1 : 0 }; // 一発目で決まるフラグ(あとから当てても変えない)
  const done = ok || !!(was && was.done);
  const wrongs = (was && Number.isFinite(was.w) ? was.w : 0) + (ok ? 0 : 1);
  const next = { ...cur, flags, ans: { ...(cur.ans || {}), [q.id]: { t: tries, f: firstOk, w: wrongs, ...(done ? { done: true } : {}) } } };
  if (ok) {
    const replies = xmasNovelPickReplies(q, 'ok', rc).length ? xmasNovelPickReplies(q, 'ok', rc) : xmasNovelPickReplies(q, String(pick), rc);
    const to = xmasNovelRepliesTo(replies);
    return { cur: next, ok: true, replies, then: to ? { to } : 'next' };
  }
  // まちがえても進む問い(r1126-099 追記1・q.pass): 返し(近い手がかり / 1回目のまちがい)→ 話し手が正しい手がかりを突きつける帯 → 正解の返しで先へ。
  //   一発目を外したことは ans の f(成績)に残る。ans の形 { t, f, w, done } は変えない
  if (q.pass && q.kind === 'present') {
    const okRows = xmasNovelPickReplies(q, 'ok', rc);
    const why = Array.isArray(q.near) && q.near.includes(pick) && xmasNovelPickReplies(q, 'near', rc).length ? xmasNovelPickReplies(q, 'near', rc) : xmasNovelPickReplies(q, 'x1', rc);
    const by = okRows[0] && okRows[0].w ? xmasNovelCastOf(okRows[0].w) : null;
    const clue = answers[0] || '';
    const band = clue ? [{ id: `${q.id}-pass`, t: 'band', x: `${by && by.name ? by.name : '探偵'}が、手がかり帳から【${clue}】を突きつけた` }] : [];
    // 正解の返しの頭の「はい。」は、選んだ人への返事なので、仲間が自分で突きつけたときは外す
    const okSelf = okRows.map((r, i) => (i === 0 && r && typeof r.x === 'string' && /^はい。\s*/.test(r.x) ? { ...r, x: r.x.replace(/^はい。\s*/, '') } : r));
    const replies = [...why, ...band, ...okSelf];
    const passed = { ...next, ans: { ...next.ans, [q.id]: { ...next.ans[q.id], done: true } } };
    const to = xmasNovelRepliesTo(replies);
    return { cur: passed, ok: false, replies, then: to ? { to } : 'next' };
  }
  // まちがい: 人ごとの返し → 近い手がかりの返し → 回数の返し(3回目からは x3)
  const personal = q.kind === 'person' ? xmasNovelPickReplies(q, String(pick), rc) : [];
  const near = q.kind === 'present' && Array.isArray(q.near) && q.near.includes(pick) ? xmasNovelPickReplies(q, 'near', rc) : [];
  const n = Math.min(3, Math.max(1, wrongs));
  let counted = [];
  for (let k = n; k >= 1 && !counted.length; k -= 1) counted = xmasNovelPickReplies(q, `x${k}`, rc);
  const replies = personal.length ? personal : near.length ? near : counted;
  const to = xmasNovelRepliesTo(replies);
  return { cur: next, ok: false, replies, then: to ? { to } : 'retry' };
};
const xmasNovelRepliesTo = (replies) => {
  for (let i = (replies || []).length - 1; i >= 0; i -= 1) if (replies[i] && replies[i].to) return replies[i].to;
  return null;
};
// 行動の選択肢の行き先の先にあるエンディングのID(強制バッドの「見たエンド」の印・r1126-099 追記1)。場面を next でたどる。無ければ null
const xmasNovelEndingAhead = (script, to) => {
  let s = to ? xmasNovelSceneById(script, to) : null;
  for (let k = 0; s && k < 12; k += 1) {
    if (s.ending && s.ending.id) return s.ending.id;
    if ((s.rows || []).some((r) => r && r.t === 'q')) return null; // 途中に分かれ道がある道は、エンドの直前ではない(r1126-102)
    s = typeof s.next === 'string' ? xmasNovelSceneById(script, s.next) : null;
  }
  return null;
};
// 上の xmasNovelEndingAhead の広い版(r1204-034 社長「名指しの結末の分かれ方」・見取り図と綴じた結末の「分かれる所」に使う)。
//   ① 行き先が行ID(DM-9-2-5 など)なら、その行のある場面の、その行から先を読む
//   ② 外しても話が進む突きつけ(pass・行き先を持たない Q11b など)は、分かれ道ではないので通り抜ける
//   強制バッドの印(上の関数)の働きは変えない
const xmasNovelQPassable = (r) => !!(r && r.t === 'q' && r.kind === 'present' && !r.route && !(Array.isArray(r.options) && r.options.length)
  && !Object.values(r.replies || {}).some((l) => Array.isArray(l) && l.some((x) => x && x.to)));
const xmasNovelEndingAheadPass = (script, to) => {
  let s = to ? xmasNovelSceneById(script, to) : null;
  let from = 0;
  if (!s && to) { const hit = xmasNovelFindRow(script, to); if (hit) { s = hit.scene; from = hit.idx; } }
  for (let k = 0; s && k < 12; k += 1) {
    if (s.ending && s.ending.id) return s.ending.id;
    if ((s.rows || []).some((r, i) => i >= from && r && r.t === 'q' && !xmasNovelQPassable(r))) return null;
    from = 0;
    s = typeof s.next === 'string' ? xmasNovelSceneById(script, s.next) : null;
  }
  return null;
};
// 推理を引っ張る人の名前(r1204-034)。主役の探偵(f_DET)がいればその子、いなければ A1 の派の主(あつ/ソラシド)。派も無ければ ''
const xmasNovelLeadNameOf = (cur) => {
  const d = xmasNovelDetectiveOf(cur);
  if (d) return d.name;
  const v = cur && cur.flags && Number.isFinite(cur.flags.f_A1) ? cur.flags.f_A1 : 0;
  return v === 2 ? 'ソラシド' : v === 1 ? 'あつ' : '';
};
// 手がかり帳のうち、問いで突きつけられる物(q.narrow があれば、その候補だけ・r1126-099 追記1)。絞った結果に正解が無ければ全部
const xmasNovelPresentable = (q, clues) => {
  const list = Array.isArray(clues) ? clues : [];
  if (!q || !Array.isArray(q.narrow) || !q.narrow.length) return list;
  const picked = list.filter((c) => q.narrow.includes(c.n));
  const ans = Array.isArray(q.answer) ? q.answer : [];
  return picked.some((c) => ans.includes(c.n)) ? picked : list;
};
// 行動の選択肢のうち、いま出せる物(条件つきの選択肢: 「オルゴールを鳴らす」は f_lullaby=1 のときだけ)
const xmasNovelOptionsOf = (q, ctx) => (Array.isArray(q && q.options) ? q.options : [])
  .map((o, i) => ({ ...o, i }))
  .filter((o) => xmasNovelCondOk(o.c, ctx));
// ---- 読んだ先の印(r1126-115 追記26 A1)。保存は読むだけ(読んだ印 read「場面ID:行ID」から場面を引く・保存は増やさない) ----
//  合流する場面(「次」・台本の並び・別の問いからも入る場面)が行き先の選択肢は、「先を読んだ」と「選んだ」がずれるので印を付けない
const xmasNovelMergeCache = new WeakMap();
const xmasNovelMergeScenes = (script) => {
  if (!script || typeof script !== 'object') return new Set();
  if (xmasNovelMergeCache.has(script)) return xmasNovelMergeCache.get(script);
  const scenes = xmasNovelScenes(script);
  const out = new Set(); const byQ = {};
  const add = (id) => { if (id) { out.add(id); out.add(xmasNovelSceneBase(id)); } };
  scenes.forEach((s, i) => {
    if (s.next && s.next !== 'END') add(s.next);
    else if (!s.next && !s.past && !xmasNovelIsEnding(s)) {
      const base = xmasNovelSceneBase(s.id);
      for (let j = i + 1; j < scenes.length; j += 1) {
        const t = scenes[j];
        if (xmasNovelIsEnding(t)) break;
        if (t.jumpOnly || (xmasNovelSceneBase(t.id) === base && t.id !== s.id)) continue;
        add(t.id);
        if (!t.cond) break;
      }
    }
    (s.rows || []).forEach((r) => { if (r && r.t === 'q') (r.options || []).forEach((o) => { if (o && o.to) (byQ[o.to] = byQ[o.to] || new Set()).add(String(r.id).replace(/\[.*$/, '')); }); });
  });
  Object.keys(byQ).forEach((to) => { if (byQ[to].size > 1) add(to); });
  xmasNovelMergeCache.set(script, out);
  return out;
};
// 読んだ場面の集まり(read の「場面ID:行ID」の場面ID)
const xmasNovelReadScenes = (read) => new Set((Array.isArray(read) ? read : []).filter((k) => typeof k === 'string').map((k) => k.slice(0, k.indexOf(':') < 0 ? k.length : k.indexOf(':'))));
// 選択肢の行き先を読んだか: 'read' 読んだ / 'new' まだ / '' 印を付けない(行き先なし・行へ戻る・合流する場面)
const xmasNovelOptionSeen = (script, cur, o, seen, readScenes) => {
  if (!o || typeof o.to !== 'string' || !o.to || o.to === 'END') return '';
  const jumped = xmasNovelJump(script, cur, o.to, seen);
  if (!jumped || jumped === cur || jumped.idx !== 0) return '';
  const sc = xmasNovelSceneById(script, jumped.scene);
  if (!sc) return '';
  const merge = xmasNovelMergeScenes(script);
  if (merge.has(sc.id) || merge.has(xmasNovelSceneBase(sc.id))) return '';
  const rs = readScenes || xmasNovelReadScenes(seen && seen.read);
  return rs.has(sc.id) ? 'read' : 'new';
};
// いちばんあとに「人を選ぶ」推理で選んだ人(台詞の {犯人にした人})。選んでいなければ null
// 人を選ぶ問いの id(台本の並び順)。台本ごとに1回だけ集める(前は呼ぶたびに台本の全行を見ていた)
const xmasNovelPersonQCache = new WeakMap();
const xmasNovelPersonQs = (script) => {
  if (!script || typeof script !== 'object') return [];
  if (!xmasNovelPersonQCache.has(script)) {
    const ids = [];
    xmasNovelScenes(script).forEach((s) => (s.rows || []).forEach((r) => { if (r && r.t === 'q' && r.kind === 'person') ids.push(r.id); }));
    xmasNovelPersonQCache.set(script, ids);
  }
  return xmasNovelPersonQCache.get(script);
};
const xmasNovelAccusedOf = (script, cur) => {
  let found = null;
  if (!cur || !cur.ans) return null;
  xmasNovelPersonQs(script).forEach((id) => {
    const a = cur.ans[id];
    if (a && typeof a.pick === 'string' && xmasNovelCastOf(a.pick)) found = a.pick;
  });
  return found;
};
// 人を選ぶ問いの候補(12人)
const xmasNovelPersonChoices = () => XMAS_NOVEL_CAST.map((c) => ({ id: c.id, name: c.name }));

// 章: 場面の chapter から。章の初めの場面(読み直しの入口)
const xmasNovelChapters = (script) => (script && Array.isArray(script.chapters) ? script.chapters : []);
const xmasNovelChapterOfScene = (script, sceneId) => {
  const s = xmasNovelSceneById(script, sceneId);
  return s ? s.chapter : null;
};

// ---- 保存 ----
//  { v:1,
//    cur: 進み具合 | null(はじめから・エンディングのあと),
//    read: [行の読んだ印(場面ID:行ID)],
//    endings: [見たエンディングID], first: {問いID:{f:一発目で当てたか}}(一番はじめに答えたときだけ書く・読み直しで変えない),
//    snaps: {章ID: 章に入ったときの {flags, clues, ans}}(章から読み直す),
//    endAt: {エンディングID: はじめて見た日時(ISO)}(エンドヒストリー), auto: オートの速さ(0=切 1=ふつう 2=はやい) }
// ---- 続きの場所の逃げ道(開催中に台本を書き換えても「つづきから」が壊れないように) ----
//  保存の場面が台本から消えたら、同じ章の頭から。章も分からなければ、直前に読んだ章の頭から(読んだ印 read のいちばん新しい物)。
//  行の位置がはみ出したら、その場面の頭から。保存は読むだけで、キーの名前・意味は変えない(⑦)
const xmasNovelChapterHead = (script, ch) => {
  if (!ch) return null;
  const ss = xmasNovelScenes(script).filter((s) => s && s.chapter === ch && !xmasNovelIsEnding(s));
  return ss.find((s) => !s.jumpOnly) || ss[0] || null;
};
//  消えた場面の章を、同じ頭の場面ID(C3-1x → C3-、DK-5-X → DK-5- → DK-)から見当を付ける
const xmasNovelGuessChapter = (script, sceneId) => {
  const parts = String(sceneId || '').split('-');
  for (let n = parts.length - 1; n >= 1; n -= 1) {
    const pre = `${parts.slice(0, n).join('-')}-`;
    if (pre === 'END-') break; // 結末の ID の頭は章を表さない
    const hit = xmasNovelScenes(script).find((s) => s && typeof s.id === 'string' && s.id.startsWith(pre) && !xmasNovelIsEnding(s));
    if (hit) return hit.chapter;
  }
  return null;
};
//  返り: { scene, snap } | null。snap は、その章に入ったときの記録(保存の snaps)があればそれ
const xmasNovelRescueScene = (script, sceneId, rescue) => {
  if (!script || !rescue) return null;
  const snapOf = (ch) => { const s = rescue.snaps && rescue.snaps[ch]; return s && xmasNovelSceneById(script, s.scene) ? s : null; };
  const tryCh = (ch) => { const head = xmasNovelChapterHead(script, ch); return head ? { scene: head, snap: snapOf(ch) } : null; };
  const own = tryCh(xmasNovelGuessChapter(script, sceneId));
  if (own) return own;
  const read = Array.isArray(rescue.read) ? rescue.read : [];
  for (let i = read.length - 1; i >= 0; i -= 1) {
    const k = read[i];
    if (typeof k !== 'string') continue;
    const s = xmasNovelSceneById(script, k.slice(0, k.indexOf(':') < 0 ? k.length : k.indexOf(':')));
    if (!s || xmasNovelIsEnding(s)) continue;
    const r = tryCh(s.chapter);
    if (r) return r;
  }
  return null;
};
// rescue … { read, snaps }(省略可)。渡すと、台本に無い場面の続きを章の頭へ逃がす。渡さなければ今までどおり null
const xmasNovelNormalizeCur = (raw, script, rescue = null) => {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.scene !== 'string') return null;
  if (script && !xmasNovelSceneById(script, raw.scene)) {
    const r = xmasNovelRescueScene(script, raw.scene, rescue);
    if (!r) return null;
    // 章に入ったときの記録があれば、その状態の章の頭から(手がかりが二重にたまらない)。無ければ今の状態のまま章の頭へ
    if (r.snap && r.snap.scene === r.scene.id) return xmasNovelNormalizeCur({ ...r.snap, idx: 0 }, script);
    return xmasNovelNormalizeCur({ ...raw, scene: r.scene.id, idx: 0, end: undefined }, script);
  }
  const flags = {};
  if (raw.flags && typeof raw.flags === 'object') Object.keys(raw.flags).forEach((k) => { const v = raw.flags[k]; if (/^f_\w+$/.test(k) && Number.isFinite(v)) flags[k] = v; });
  const clues = Array.isArray(raw.clues) ? raw.clues.filter((c) => c && typeof c.n === 'string').map((c) => ({ n: c.n, d: typeof c.d === 'string' ? c.d : '' })) : [];
  const ans = {};
  if (raw.ans && typeof raw.ans === 'object') Object.keys(raw.ans).forEach((k) => {
    const a = raw.ans[k];
    if (a && typeof a === 'object' && Number.isFinite(a.t)) ans[k] = { t: Math.max(1, Math.floor(a.t)), f: a.f === true, ...(Number.isFinite(a.w) && a.w >= 0 ? { w: Math.floor(a.w) } : {}), ...(a.done ? { done: true } : {}), ...(Number.isInteger(a.pick) || (typeof a.pick === 'string' && a.pick.length < 40) ? { pick: a.pick } : {}) };
  });
  let idx = Number.isInteger(raw.idx) && raw.idx >= 0 ? raw.idx : 0;
  if (script) { // 行の位置が場面の行の数をはみ出したら(台本の行が減った)、場面の頭から
    const sc = xmasNovelSceneById(script, raw.scene);
    if (sc && Array.isArray(sc.rows) && idx >= sc.rows.length) idx = 0;
  }
  const panel = {};
  if (raw.panel && typeof raw.panel === 'object') Object.keys(raw.panel).forEach((k) => { if (xmasNovelCastOf(k) && XMAS_NOVEL_PANEL_STATES.includes(raw.panel[k])) panel[k] = raw.panel[k]; });
  const end = typeof raw.end === 'string' && (!script || xmasNovelSceneById(script, raw.end)) ? raw.end : null;
  return { scene: raw.scene, idx, flags, clues, ans, panel, ...(end ? { end } : {}) };
};
const xmasNovelNormalize = (raw, script = null) => {
  const r = raw && typeof raw === 'object' ? raw : {};
  const strs = (v, max) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === 'string' && x))].slice(-max) : []);
  const first = {};
  if (r.first && typeof r.first === 'object') Object.keys(r.first).forEach((k) => { const a = r.first[k]; if (a && typeof a === 'object' && typeof a.f === 'boolean') first[k] = { f: a.f }; });
  const snaps = {};
  if (r.snaps && typeof r.snaps === 'object') Object.keys(r.snaps).forEach((k) => {
    const s = r.snaps[k];
    if (!/^C\d+$|^END$/.test(k) || !s || typeof s !== 'object') return;
    const c = xmasNovelNormalizeCur({ ...s, scene: typeof s.scene === 'string' ? s.scene : '' }, script);
    if (c) snaps[k] = c;
  });
  const endAt = {};
  if (r.endAt && typeof r.endAt === 'object') Object.keys(r.endAt).forEach((k) => { const t = r.endAt[k]; if (/^END-[A-Z]+\d*$/.test(k) && typeof t === 'string' && Number.isFinite(Date.parse(t))) endAt[k] = t; });
  return {
    v: 1,
    cur: xmasNovelNormalizeCur(r.cur, script, { read: strs(r.read, XMAS_NOVEL_READ_MAX), snaps }),
    // 読んだ行。前は 6000 で古い物から切っていた。台本が 3800 行を超え、遺された影(r1126-115 追記34)が読んだ行で開くので、
    //   台本が増えても古い死が閉じないよう広げる(切る数を増やすだけ。前の保存はそのまま読める)
    read: strs(r.read, XMAS_NOVEL_READ_MAX),
    // 見たエンディング。前は 50 個で切っていて、エンドが57個に増えて古い物から落ちていた(はじめて見た日時 endAt は全部残っている)。
    //   上限を広げ、endAt にあって endings から落ちた物は戻す(毎回同じ結果になるだけで、何かを足し増す処理ではない)
    endings: [...new Set([...strs(r.endings, 1000), ...Object.keys(endAt)])],
    first,
    snaps,
    endAt,
    auto: [0, 1, 2].includes(r.auto) ? r.auto : 0,
  };
};
// ---- 記録を書く前に、端末の記録と合わせる(形もキーも変えない・何度合わせても同じ中身) ----
//  base … この画面が前に読んだ・書いた記録(まだ無ければ null) / mine … この画面がいま持つ記録 / disk … 端末にいまある記録。どれも正規化した物
//  結末・読んだ印・一番はじめの答えは減らさない。続きの場所・章の頭・自動送りは、この画面で変えた時だけこの画面の物にする
const xmasNovelSame = (a, b) => a === b || JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);
// 名前つきの一覧。この画面で足した・変えた物だけこの画面の物にする。drop … この画面で消した物を消すか
const xmasNovelMergeMap = (base, mine, disk, drop = false) => {
  const b = base || {}; const out = { ...disk };
  Object.keys(mine).forEach((k) => { if ((!drop && !(k in out)) || !xmasNovelSame(mine[k], b[k])) out[k] = mine[k]; });
  if (drop) Object.keys(b).forEach((k) => { if (!(k in mine)) delete out[k]; });
  return out;
};
const xmasNovelMergeSave = (base, mine, disk) => {
  const b = base || {}; const pick = (k) => (xmasNovelSame(mine[k], b[k]) ? disk[k] : mine[k]);
  const endAt = { ...disk.endAt }; // はじめて見た日時は早い方
  Object.keys(mine.endAt).forEach((k) => { if (!endAt[k] || Date.parse(mine.endAt[k]) < Date.parse(endAt[k])) endAt[k] = mine.endAt[k]; });
  return { v: 1, cur: pick('cur'), read: [...new Set([...disk.read, ...mine.read])], endings: [...new Set([...disk.endings, ...mine.endings])],
    first: { ...mine.first, ...disk.first }, // 両方にある時は、先に端末へ残った答え
    snaps: xmasNovelMergeMap(b.snaps, mine.snaps, disk.snaps), endAt, auto: pick('auto') };
};
// 画面が持つ記録に、端末で合わさった結末・読んだ印・答えを足す(続きの場所は動かさない)。足す物が無ければ、元の物をそのまま返す
const xmasNovelGrowSave = (now, wrote) => {
  const more = (k) => { const has = new Set(now[k]); return wrote[k].some((x) => !has.has(x)); };
  if (!more('endings') && !more('read') && xmasNovelSame(now.first, { ...now.first, ...wrote.first })) return now;
  return { ...now, read: [...new Set([...wrote.read, ...now.read])], endings: [...new Set([...wrote.endings, ...now.endings])], first: { ...now.first, ...wrote.first }, endAt: { ...now.endAt, ...wrote.endAt } };
};
// 周の記録: 周は進んでいる方。同じ周なら答えを合わせる(両方にある時は、先に端末へ残った答え)。最高は多い方(同じ数なら早い周)
const xmasNovelMergeRuns = (base, mine, disk) => ({
  v: 1, run: Math.max(mine.run, disk.run),
  ans: mine.run === disk.run ? { ...mine.ans, ...disk.ans } : (mine.run > disk.run ? mine : disk).ans,
  best: mine.best.n > disk.best.n || (mine.best.n === disk.best.n && mine.best.run < disk.best.run) ? mine.best : disk.best,
});
// 一番はじめの答えを記録(読み直しでは書き変えない)。一発で当てた数は記録だけ(称号はやめた・r1126-022 の決め)
const xmasNovelRecordFirst = (save, qid, ok) => {
  if (!save || !qid || (save.first && save.first[qid])) return save;
  return { ...save, first: { ...(save.first || {}), [qid]: { f: !!ok } } };
};
// 一番はじめの答えで、一発で当てた数(記録だけ)
const xmasNovelPerfectCount = (script, save) => xmasNovelScoreOf(script, save && save.first);
// ---- 周ごとの一発正解(2026-12-01 社長「はじめから」で数え直す。周ごとに数え、最も良い周を残す・何周目の記録かも出す) ----
//  新しいキー mh_xmas_novel_runs_v1。mh_xmas_novel_v1 の first(一番はじめの答え)は消さず、意味も変えない(⑦)
//  { v:1, run: いまの周の番号(1〜), ans: { 問いID: { f } }(2周目からの、その周で最初の答え), best: { n: 最高の数, run: その周 } }
//  1周目の答えは first と同じとして数える(前からの記録がそのまま「1周目の記録」になる)。
//  最高は「多い方」だけを取る(同じ数なら早い周のまま・少なくても減らさない)ので、何度読み直しても二重に数えない
const XMAS_NOVEL_RUNS_KEY = 'mh_xmas_novel_runs_v1';
const XMAS_NOVEL_RUN_MAX = 999;
const xmasNovelRunsNormalize = (raw) => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const run = Number.isInteger(r.run) && r.run >= 1 ? Math.min(r.run, XMAS_NOVEL_RUN_MAX) : 1;
  const ans = {};
  if (r.ans && typeof r.ans === 'object' && !Array.isArray(r.ans)) Object.keys(r.ans).forEach((k) => { const a = r.ans[k]; if (/^[A-Za-z0-9_-]{1,24}$/.test(k) && a && typeof a === 'object' && typeof a.f === 'boolean') ans[k] = { f: a.f }; });
  const b = r.best && typeof r.best === 'object' ? r.best : {};
  const best = Number.isInteger(b.n) && b.n >= 0 && Number.isInteger(b.run) && b.run >= 1 ? { n: b.n, run: Math.min(b.run, XMAS_NOVEL_RUN_MAX) } : { n: 0, run: 1 };
  return { v: 1, run, ans, best };
};
// いまの周の答え(1周目は first)
const xmasNovelRunAns = (save, runs) => (!runs || runs.run <= 1 ? (save && save.first) || {} : runs.ans);
// いまの周の成績: { got: 一発で当てたまとまりの数, done: 答え終わったまとまりの数 }
const xmasNovelRunNow = (script, save, runs) => {
  const a = xmasNovelRunAns(save, runs);
  return { got: xmasNovelScoreOf(script, a), done: xmasNovelScoreGroups(script).filter((g) => g.qs.every((q) => a[q])).length };
};
// 最高: 残してある最高と、いまの周の数の多い方(同じ数なら早い周のまま)
const xmasNovelRunBest = (script, save, runs) => {
  const r = runs || xmasNovelRunsNormalize(null);
  const now = xmasNovelRunNow(script, save, r).got;
  return now > r.best.n ? { n: now, run: r.run } : r.best;
};
// 答えたとき(save は first を書いたあとの物): 2周目からは、その周で最初の答えだけを残す。最高は上がるときだけ上書き
const xmasNovelRunRecord = (script, save, runs, qid, ok) => {
  const r = runs || xmasNovelRunsNormalize(null);
  const next = r.run > 1 && qid && !r.ans[qid] ? { ...r, ans: { ...r.ans, [qid]: { f: !!ok } } } : r;
  return { ...next, best: xmasNovelRunBest(script, save, next) };
};
// 「はじめから」: いまの周で1問でも答えていれば、最高を確かめてから周を1つ進める(答えていない周は数えず、番号も進めない)
const xmasNovelRunNext = (script, save, runs) => {
  const r = runs || xmasNovelRunsNormalize(null);
  const best = xmasNovelRunBest(script, save, r);
  if (!Object.keys(xmasNovelRunAns(save, r)).length) return { ...r, best };
  return { v: 1, run: Math.min(r.run + 1, XMAS_NOVEL_RUN_MAX), ans: {}, best };
};
// エンドヒストリーに記録(はじめて見た日時だけ残す)
const xmasNovelRecordEnding = (save, endingId, iso) => {
  const endings = save.endings.includes(endingId) ? save.endings : [...save.endings, endingId];
  const endAt = save.endAt && save.endAt[endingId] ? save.endAt : { ...(save.endAt || {}), [endingId]: iso };
  return { ...save, endings, endAt };
};

// エンディングの種類の名前(一覧の札)
const XMAS_NOVEL_ENDING_KINDS = Object.freeze({
  good: { label: '真グッド', tone: '#f5d27a' },
  normal: { label: 'ノーマルグッド', tone: '#b9c7e6' },
  bad: { label: 'バッドエンド', tone: '#e07a7a' },
  another: { label: '偽りエンド', tone: '#e8a95b' },
  forced: { label: '強制バッド', tone: '#b0303a' },
  accuse: { label: '名指しエンド', tone: '#a78bd8' },
  omake: { label: 'おまけ', tone: '#7fd6a8' },
  unsolved: { label: '迷宮入り', tone: '#8fa3c8' }, // r1126-108: 黒いサンタが誰か分からないまま終わる
  truebad: { label: '真相のその先', tone: '#8fd0e6' }, // r1126-108 第3弾: 真ルートの終章で選びまちがえる
  ifroute: { label: 'もしも', tone: '#d9a7c7' }, // r1126-115: しおりで開く、別ジャンルのもしもの話
  pov: { label: '視点の編', tone: '#b6c98f' }, // r1126-115: 真グッドのあとに開く、助手の視点の編
  detective: { label: '助手の解決', tone: '#f0c4a0' }, // r1126-115 追記19: みゅあ・きき・えるびんが推理を引っ張って解いた道のエンド
});

// ---- 分岐の地図「聖夜の見取り図」の読み直し(r1126-102) ----
//  保存は新しいキー mh_xmas_novel_route_v1 だけ(mh_xmas_novel_v1 は形も中身も変えない・⑦)。
//  { v:1, at:{ "<問いID>|<派 0〜2>": その問いの行に止まった時の cur }, back: 読み直す前の cur | null, seeded: 0|1 }
//  付与・補償・数を足す処理は無い(上書きと読み出しだけ)。seeded は「今の保存から機械で作る」を1回だけにする印
const XMAS_NOVEL_ROUTE_KEY = 'mh_xmas_novel_route_v1';
// at のキー「<問いID>|<派>」の形。問いID は台本の問いの行の id そのまま(A1・Q2a・APM0・ADX10・AWZ1 …)。
//   2026-12-02 まで /^[AQ]\d+[a-z]?/ だけを通していて、英字が2字以上の問い(APM0・AV1・ADX10 など)の記録を、書くたびに捨てていた
//   (見取り図の「分かれ道 4/7」が埋まらない不具合)。台本の問いの id が全部この形に合うかは tools/novel/xmas-novel-mark-lock-check.js が見張る
const XMAS_NOVEL_ROUTE_KEY_RE = /^([A-Za-z][A-Za-z0-9_]*)\|([0-2])$/;
// at に持つ分かれ道の数の上限(問いの数 × 派 3 より多く。前は 120 で、両方の派を読むと後から通った分かれ道が残らなかった)
const XMAS_NOVEL_ROUTE_MAX = 480;
const xmasNovelRouteKeyOf = (qid, cur) => {
  const side = cur && cur.flags && Number.isFinite(cur.flags.f_A1) ? Math.max(0, Math.min(2, Math.floor(cur.flags.f_A1))) : 0;
  return `${qid}|${side}`;
};
const xmasNovelRowAt = (script, cur) => {
  const scene = cur ? xmasNovelSceneById(script, cur.scene) : null;
  const row = scene && Array.isArray(scene.rows) ? scene.rows[Number(cur.idx) || 0] : null;
  return row || null;
};
// ---- 保存の形 v2(軽くした形・r1126-115 窓口の頼み) ----
//  v1: at の分かれ道ごとに、続きの状態(手がかり帳の文・答えの記録)をまるごと持っていた。同じ手がかりの文が分かれ道の数だけ並び、分かれ道を足すたびに重くなった。
//  v2: 手がかり(名前と文)と答えの記録を、保存全体の辞書 cl・an へ1回ずつ入れ、分かれ道ごとには番号の並び c・a だけを持つ。
//      scene・idx・flags・panel・end は v1 と同じ名前のまま持つ(古い版のゲームが読んでも、場所とフラグには戻れる)。
//  読むのは v1・v2 のどちらも(ここで v2 を v1 と同じ中身に戻してから正規化する)。書くのは v2 だけ。キーの名前・意味は変えない。
//  形を変えるだけで、何かを足し増す処理は無い(何度読んでも書いても中身は同じ)ので、一度きりの印は要らない
const xmasNovelRoutePack = (route) => {
  const cl = []; const clIx = new Map(); const an = []; const anIx = new Map();
  const ci = (c) => { const k = `${c.n}\u0000${c.d}`; if (!clIx.has(k)) { clIx.set(k, cl.length); cl.push([c.n, c.d]); } return clIx.get(k); };
  const ai = (q, a) => { const k = JSON.stringify([q, a]); if (!anIx.has(k)) { anIx.set(k, an.length); an.push([q, a]); } return anIx.get(k); };
  const one = (c) => {
    if (!c) return null;
    const { clues, ans, ...rest } = c;
    return { ...rest, c: (clues || []).map(ci), a: Object.keys(ans || {}).map((q) => ai(q, ans[q])) };
  };
  const r = route && typeof route === 'object' ? route : {};
  const at = {};
  Object.keys(r.at || {}).forEach((k) => { at[k] = one(r.at[k]); });
  return { v: 2, cl, an, at, back: one(r.back), seeded: r.seeded === 1 ? 1 : 0 };
};
// v2 の1か所を、v1 と同じ { scene, idx, flags, clues, ans, panel, end } に戻す(壊れた番号は捨てる。正規化は呼ぶ側で通す)
const xmasNovelRouteUnpackCur = (p, cl, an) => {
  if (!p || typeof p !== 'object' || (!Array.isArray(p.c) && !Array.isArray(p.a))) return p;
  const { c, a, ...rest } = p;
  const clues = (Array.isArray(c) ? c : []).map((i) => (Number.isInteger(i) ? cl[i] : null)).filter((x) => Array.isArray(x) && typeof x[0] === 'string').map((x) => ({ n: x[0], d: typeof x[1] === 'string' ? x[1] : '' }));
  const ans = {};
  (Array.isArray(a) ? a : []).forEach((i) => { const v = Number.isInteger(i) ? an[i] : null; if (Array.isArray(v) && typeof v[0] === 'string' && v[1] && typeof v[1] === 'object') ans[v[0]] = v[1]; });
  return { ...rest, clues, ans };
};
const xmasNovelRouteNormalize = (raw, script = null) => {
  let r = raw && typeof raw === 'object' ? raw : {};
  if (r.v === 2) { // 軽くした形 → v1 と同じ中身へ
    const cl = Array.isArray(r.cl) ? r.cl : []; const an = Array.isArray(r.an) ? r.an : [];
    const at = {};
    if (r.at && typeof r.at === 'object') Object.keys(r.at).forEach((k) => { at[k] = xmasNovelRouteUnpackCur(r.at[k], cl, an); });
    r = { at, back: xmasNovelRouteUnpackCur(r.back, cl, an), seeded: r.seeded };
  }
  const at = {};
  if (r.at && typeof r.at === 'object') Object.keys(r.at).forEach((k) => {
    if (Object.keys(at).length >= XMAS_NOVEL_ROUTE_MAX) return;
    const m = XMAS_NOVEL_ROUTE_KEY_RE.exec(k);
    if (!m) return;
    let c = xmasNovelNormalizeCur(r.at[k], script);
    // 台本の書き換えで問いの行が動いた・場面が変わった分かれ目は、同じ問いの行を探して指し直す(見つからなければ捨てる)
    if (script && r.at[k] && typeof r.at[k] === 'object') {
      const now = c ? xmasNovelRowAt(script, c) : null;
      // 指し直すのは、場所が壊れているとき(場面が無い・行がはみ出した・問いの行でない)だけ。別の問いの行を指す物は別の分かれ道の状態なので捨てる
      if (!now || now.t !== 'q') {
        const sc = c ? xmasNovelSceneById(script, c.scene) : null;
        const inScene = sc && Array.isArray(sc.rows) ? sc.rows.findIndex((x) => x && x.t === 'q' && x.id === m[1]) : -1;
        const found = inScene >= 0 ? { scene: sc, idx: inScene } : xmasNovelFindRow(script, m[1]);
        c = found && found.scene.rows[found.idx].t === 'q' ? xmasNovelNormalizeCur({ ...r.at[k], scene: found.scene.id, idx: found.idx }, script) : null;
      }
    }
    if (!c) return;
    if (script) { const row = xmasNovelRowAt(script, c); if (!row || row.t !== 'q' || row.id !== m[1]) return; } // 台本が変わって問いの行でなくなった物は捨てる
    at[k] = c;
  });
  return { v: 1, at, back: xmasNovelNormalizeCur(r.back, script), seeded: r.seeded === 1 ? 1 : 0 };
};
// 書く前に端末の記録と合わせる(xmasNovelMergeSave と同じ考え方)。分かれ道は減らさない
const xmasNovelMergeRoute = (base, mine, disk) => {
  const b = base || {};
  return { v: 1, at: xmasNovelMergeMap(b.at, mine.at, disk.at), back: xmasNovelSame(mine.back, b.back) ? disk.back : mine.back, seeded: mine.seeded === 1 || disk.seeded === 1 ? 1 : 0 };
};
// 問いの行に着いたときに、その時の状態を残す(同じ分かれ道は一番新しく通った時で上書き)
const xmasNovelRouteRecord = (route, script, cur) => {
  const row = xmasNovelRowAt(script, cur);
  if (!route || !row || row.t !== 'q') return route;
  const c = xmasNovelNormalizeCur(cur, script);
  if (!c) return route;
  return { ...route, at: { ...route.at, [xmasNovelRouteKeyOf(row.id, c)]: c } };
};
// 結末の「選び直す」「選択の直前からやり直す」(2026-12-01 社長「死んでないはずの俺が死んだことになってる」):
//   前は、結末に着いた時の状態のまま問いの行へ跳んでいたので、死の分岐で付いた印(登場人物の死・行方不明、フラグ、手がかり)が残った。
//   戻る先が問いの行なら、その問いに着いた時の状態(地図の分かれ道の記録 route.at・問いに着くたびに上書き)へ丸ごと戻す。
//   2つ以上前の問いへ戻る結末(END-X11 → A5 など)も、その問いの記録で戻る。記録が無い時(地図を読み込む前など)は前と同じ跳び方。
//   見た結末・読んだ印・一番はじめの答え(save.first)・周の記録は、保存の側にあるので巻き戻らない
const xmasNovelRetryCur = (script, cur, to, seen, route) => {
  const jumped = xmasNovelJump(script, cur, to, seen);
  const row = xmasNovelRowAt(script, jumped);
  if (!row || row.t !== 'q' || !route || !route.at || typeof route.at !== 'object') return jumped;
  for (const k of [xmasNovelRouteKeyOf(row.id, jumped), `${row.id}|0`]) {
    const snap = route.at[k];
    if (snap && typeof snap === 'object' && xmasNovelRowAt(script, snap) === row) return { ...snap };
  }
  return jumped;
};
// 地図を入れる前に通った分かれ道を、今の保存(章の頭の状態 snaps・読んだ印 read・続き cur)から機械で作る(1回だけ)。
//   章の頭から、安全な方・正解で、その章の中だけ進める。読んだ印のある問いの行だけを残す。やり直しのない推理(1回目・2回目)は残して止まる
const xmasNovelRouteSeed = (script, save, route) => {
  const base = route || xmasNovelRouteNormalize(null, script);
  if (base.seeded === 1) return base;
  const read = new Set((save && Array.isArray(save.read)) ? save.read : []);
  let at = { ...base.at };
  const keep = (cur, row) => { const k = xmasNovelRouteKeyOf(row.id, cur); if (!at[k] && read.has(row.k)) { const c = xmasNovelNormalizeCur(cur, script); if (c) at = { ...at, [k]: c }; } };
  const snaps = save && save.snaps && typeof save.snaps === 'object' ? save.snaps : {};
  // 派(A1 で選んだ方)は続きの場所から。読み終えて続きが空なら、章の頭の記録から(r1126-108: 第1章の A1 のあとの A1b まで作る)
  const sideOf = (c) => (c && c.flags && Number.isFinite(c.flags.f_A1) && c.flags.f_A1 > 0 ? c.flags.f_A1 : 0);
  const sideOfSave = sideOf(save && save.cur) || Object.keys(snaps).map((k) => sideOf(snaps[k])).find((v) => v > 0) || 0;
  Object.keys(snaps).filter((k) => /^C\d+$/.test(k)).forEach((chId) => {
    let st = xmasNovelSettle(script, snaps[chId]);
    for (let guard = 0; st && st.row && guard < 3000; guard += 1) {
      if (!st.scene || st.scene.chapter !== chId) break;
      const r = st.row;
      if (r.t !== 'q') { st = xmasNovelStep(script, xmasNovelApplyRow(st.cur, r)); continue; }
      keep(st.cur, r);
      if (r.once) break;
      let pick = null;
      if (r.kind === 'present') pick = (r.answer || [])[0];
      else if (r.kind === 'action') {
        const opts = xmasNovelOptionsOf(r, xmasNovelCtx(script, st.cur, (save && save.endings) || []));
        if (r.id === 'A1') { const o = opts.find((x) => x.i === sideOfSave - 1); if (!o) break; pick = o.i; }
        else {
          // 遅れて効く危ない選択(f_late_*=1 を書く・行き先は書かない)も避ける。避けないと第2章の A2b から強制バッドへ入り、その先の分かれ目ができなかった
          const late = (o) => (o.set || []).some((x) => /^f_late_/.test(x.k) && x.v === 1);
          const safe = opts.find((o) => !(o.to && xmasNovelEndingAhead(script, o.to)) && !late(o)); if (!safe) break; pick = safe.i;
        }
      }
      if (pick === null || pick === undefined) break;
      const a = xmasNovelAnswer(script, st.cur, r, pick, (save && save.endings) || []);
      let c = a.cur; (a.replies || []).forEach((x) => { c = xmasNovelApplyRow(c, x); });
      st = a.then === 'next' ? xmasNovelStep(script, c) : a.then === 'retry' ? null : xmasNovelSettle(script, xmasNovelJump(script, c, a.then.to));
    }
  });
  if (save && save.cur) { const row = xmasNovelRowAt(script, save.cur); if (row && row.t === 'q') keep(save.cur, row); }
  return { ...base, at, seeded: 1 };
};

// ============================================================
// ビートクエストの技の場面を、モンヒロサクセスの試合の舞台(56-monsuc-boutfx-*)でそのまま描くつなぎ(2026-12-24 社長「モンサククオリティのほうがたかそうだね」)
//   動き・溜め・効果・カメラは data/bout-moves/ の振り付けのまま。ここが決めるのは、背景・立ち位置と大きさ・当たりの時刻・音の重ねだけ
//   見た目と音だけで、計算・点・保存には触れない。使えない時は null を返し、呼ぶ側が今までの場面を出す
//   面(WebGL)は1手ごとに作り、場面が消える時に必ず手放す(演奏へ持ち越さない)。作る間は、同じ場所に2体を立たせた絵(BeatQuestBoutStill)を出す
// ============================================================
const BEAT_QUEST_BOUT_LEAD = 60, BEAT_QUEST_BOUT_WAIT = 2600; // 構えに入るまでの間 / 用意を待つ上限(ms)。過ぎたら今までの場面で始める
// 'bq:' で始まる名前は、ビートクエストのために作った振り付け(data/bout-moves/beat-quest-foes.js)。
// サクセスに同じ名前の技が無い時の、近い動きの技。[なかま, '名前>サクセスの技 …']。武器で覚える本編の技名と、物語の敵の技名
const BEAT_QUEST_BOUT_NEAR = Object.freeze(Object.fromEntries(Object.entries({
  mocchi: '桜吹雪>さくら吹雪 火の粉吹雪>さくら吹雪 もっさん>もっさまん 枝垂れ桜>枝垂ざくら 枝垂れ炎>枝垂ざくら 親分超ローリン>超ローリンモッチ 超モッチ砲2>超モッチ砲 超モッチ砲3>超モッチ砲 超モッチ砲ゴッド>超モッチ砲 超モッチ砲ブルー>超モッチ砲 超炎モッチ砲ゴッド>超モッチ砲 超蒼炎モッチ砲>超モッチ砲',
  suezo: 'なめキッス>キッス タンはき>ツバはき 超食う>食う 超歌う>歌う 瞬間移動熱視線>超熱視線',
  golem: 'パンチ>のびーるパンチ チョップ>ビンタ ハエタタキ>ハエたたき 大パンチ>掌打 大岩落とし>フライングプレス 隕石落とし>大ハエタタキ 超竜巻アタック>竜巻アタック 超ぐるぐるアタック>ぐるぐるアタック 銀河破壊>地震',
  tiger: 'たいあたり>体当たり 突進>体当たり つながるワンツー>ワンツー 無制限バースト>ライジングブースト 炎撃>bq:炎撃 かがやきいき>ブリザード 氷雷突殺>突き刺し 祭りの回転アタック>空中回転アタック 自慢のブースト>ライジングブースト',
  ham: 'ワンツー>ワン・ツー 大放屁>大砲屁 超放屁>大砲屁 フラフラダンス>瞬撃 超暗けい>暗けい デンプシーロール>ワン・ツー マジワンツー>ワン・ツー',
  pixie: 'ディープキッス>なげキッス アンコールキッス>なげキッス コズミッグバン>コズミックバン コズミックライブ>コズミックバン テラレイ>ギガレイ ギガメロディ>ギガレイ メロディレイ>メガレイ メガメロディ>メガレイ ハミング>レイ テラバン>ビッグバン テラボイスバン>ビッグバン ビッグバンライブ>ビッグバン ボイスバン>バン サンダービート>サンダー ヒールソング>ヒールレイド ドラゴ・ノヴァ>アストラルレイ テラメロディ>アストラルレイ ノヴァ・フィナーレ>アストラルレイ',
  pandora: '天使のアリア>ルミナスレイ 悪魔のシャウト>アビスサンダー 聖と魔のハーモニー>アストラルクロスレイ 堕天のデュエット>ツインビッグバン',
  monol: '針ぶっ刺し>針ぶっさし 針かみつき>ひっかき 2連アタック>体当たり 3連アタック>ドリルアタック 超たおれこみ>大たおれこみ 超針ぶっ刺し>超針ぶっさし サケビ声>おんば 超おんぱ>超おんば 怪光線>トリオビームX ファームアルファ>オーロラゲート フォームガンマ>クリムゾンブレイク',
  plant: 'ビンタ>つっつき 雑草魂>コンビネーション ドリルコンビネーション>コンビネーション フェイスドリル>連続つっつき 超捕食>捕食 花粉>ミツ キンプン>花吹雪 クリスマスツリー>デスブルーム',
  zan: 'サマーソルト>レッグアーク ダブルショット>シングルショット トリプルサマー>ダブルサマー アサルトダンス>アサルトレイド リバースレイド>ソニックナイフ ソニックレイヴ>ライジングレイヴ アサルトライジング>ライジングレイヴ ブラッディクロス>ダークホウスト',
  ark: '闇を裂く刃となれ>翔べ震律の刃よ 花弁よ蒼穹を舞え>翔べ震律の刃よ 星屑の記憶よ甦れ>裁きの光よ下れ 終わりなき祈りよ響け>祈れ輪廻の環よ 聖夜の鐘を鳴響け>聖光よ奇跡を灯せ 天の慈悲を示されよ>天の慈悲よ示されよ 永劫の贖いを全うせよ>黎明よ終焉を照らせ',
  undine: '超アイスブレード>アイスブレード 超アクアウィップ>アクアウィップ アクアゲイザー>アクアウォール オーシャンノヴァ>アクアドーム',
  ghost: 'グランドイリュージョン>Woフォーチュン 帳面ハンマー>ピコピコハンマー',
  illumine: 'ムーンライトヴェール>エーテルアイス ルミナスオーロラ>アルカナフレア ドールバッシュ>シールドバッシュ キャットクロウ>アサシンクロウ ハートアロー>アサルトアロー ドリームダンス>ブレードダンス パステルソード>バスターソード ララバイノクターン>ノクターン スウィートドリーム>モーニングスター ドリーミィパレード>クリムゾンノヴァ',
  kyubi: '織姫のくちづけ>求愛 神狐星火>神狐蒼火 八鈴天衝>八嵐天衝',
}).map(([f, t]) => [f, Object.fromEntries(t.split(' ').map((x) => x.split('>')))])));
// サクセスにいない敵(楽器のおばけなど)は、近い技を持つ子の振り付けを借りる。絵はその敵のまま・腕の切り出しはしない(モノリスの技は、絵を板に貼るので借りない)
const BEAT_QUEST_BOUT_LEND = Object.freeze({
  どんどこ連打: ['Kuromy', 'バク突進ずつき'], ばちさばき: ['Melody', 'メロディタクト'], 祭りばやし: ['Melody', '音符シャワー'], 大太鼓の一打: ['Golem', 'フライングプレス'], 百雷の乱れ打ち: ['Tiger', '落雷共鳴'],
  不協和音: ['Suezo', '歌う'], 黒弓の一閃: ['Zan', 'ソニックナイフ'], 仮面のカノン: ['Kuromy', '黒音符バースト'], 闇のカプリース: ['Kuromy', 'ダークオーロラ'], 葬送のソナタ: ['Kuromy', 'ブラックノートライト'],
  かみつき: ['Suezo', 'かみつき'], べろべろ舌: ['Suezo', 'なめる'], 金貨の雨: ['Ghost', '運命のコイン'], 大口ばくり: ['Suezo', '食う'], 宝の山なだれ: ['Ghost', '大きなおとしもの'],
  ひそひそノイズ: ['Kuromy', 'ドクロ音符ショット'], 音かじり: ['Suezo', 'かみつき'], 静寂の霧: ['Undine', 'ブラッドミスト'], 音符のみこみ: ['Kuromy', '黒音符バースト'], 無音の闇: ['Kuromy', 'ダークオーロラ'],
});
// その敵のために作った技(data/bout-moves/beat-quest-foes.js の 'bq:' の技)。'見た目(無ければ種族)/技の名前'
// 絵だけを替えた敵の技の音は、元の技の名前で引く('種類/bq:技' → '種類/元の技'。表は beat-quest-foes.js の seOf)
const beatQuestBoutSeName = (n) => { const i = n.indexOf('/'); return ((MSX_FX_MOVES.bqfoe || {}).seOf || {})[n.slice(i + 1)] || n; };
// 元の振り付けを、ほかの種族から借りている技(その種族のファイルも読む)
const BEAT_QUEST_FOE_FROM = Object.freeze({ 'BqDrum/百雷の乱れ打ち': 'Tiger', 'BqBandMember/闇のカプリース': 'Kuromy', 'BqBandMember/黒弓の一閃': 'Zan', 'BqBandMember/不協和音': 'Suezo' });
// 技の名前が、ほかの敵と同じ時の、振り付けの名前
const BEAT_QUEST_FOE_SAME = Object.freeze({ 'BqStory6/コンビネーション': 'コンビネーション・泥棒' });
const BEAT_QUEST_FOE_OWN = new Set(['BqStory1/横綱ドラゴンパンチ', 'BqDrum/大太鼓の一打', 'BqStory10/掌打', 'BqBandMember/仮面のカノン', 'BqDrum/どんどこ連打', 'BqStory10/ぐるぐるアタック', 'BqStory1/横綱バックナックル', 'BqStory4/投げ飛ばし', 'BqStory5/ベロビンタ', 'BqStory6/泣きびっくりドクロ', 'BqStory10/大ハエタタキ', 'BqStory10/大でこぴん', 'BqStory2/親分大モッチ砲', 'BqStory6/ドクロビーム', 'BqStory1/どすこい瞬撃', 'BqStory3/コンビネーション', 'BqStory6/コンビネーション', 'BqStory9/広場のワンツー', 'BqStory2/超ガッチョ', 'BqStory4/サンダー', 'BqStory4/メガレイ', 'BqStory4/ギガレイ', 'BqStory4/ギガライトニング', 'BqStory4/アストラルレイ', 'BqStory4/ギガサンダー', 'BqStory4/ビッグバン', 'BqStory4/コズミックバン', 'BqStory9/自慢の雷撃コンボ', 'BqStory9/超雷撃', 'BqStory9/広場の落雷共鳴', 'BqDrum/百雷の乱れ打ち', 'BqStory5/クロノキネシス', 'BqStory9/祭りのブリザード', 'BqStory4/なげキッス', 'BqBandMember/闇のカプリース', 'BqBandMember/黒弓の一閃', 'BqStory5/歌う', 'BqStory6/帳面RSF', 'BqStory6/運命のコイン', 'BqStory3/ばちデスブルーム', 'BqStory2/草原もっちゃん', 'BqStory2/大あばれもっさま', 'BqStory2/花冠もっさまん', 'BqStory2/親分超ローリン', 'BqBandMember/不協和音', 'BqStory5/かみつき', 'BqStory5/なめる', 'BqStory10/ハエたたき', 'BqStory10/竜巻アタック', 'BqStory1/横綱回し蹴り', 'BqStory3/乱れ咲き', 'BqStory3/夜道の連続つっつき', 'BqStory3/道草花吹雪', 'BqStory3/村はずれ捕食', 'BqStory4/ヒールレイド', 'BqStory4/ファイトクラウド', 'BqStory6/帳面連続カード', 'BqStory1/腹鼓大砲屁', 'BqStory2/草原の超モッチ砲', 'BqStory2/親分ローリンモッチ', 'BqStory2/草原のぺろりん', 'BqStory4/バン', 'BqStory4/ライトニング', 'BqStory4/レイ', 'BqStory9/祭りの終狼咆哮', 'BqStory10/でこぴん']);
// 戦いで本当に出る技。物語の敵は、専用の技(黒弓の一閃など)に置きかわる(beatQuestFoeTechNow と同じ引き方)
const beatQuestShownTech = (b, m, id) => { const L = m === b.foe ? beatQuestStoryFoeOriginals(b.bossId, m.sp, m.kind) : null; return (L && L.find((t) => t.chartId === id)) || beatQuestTechById(m.sp, id, m); };
// 強い炎・当たりなどの焼いた絵(39-beat-quest-power-sheets.jsx)を先に読む。大きい元の画像は持ち続けず、使うコマだけを小さく写しておく
const BEAT_QUEST_POWER_PICS = new Map(), BEAT_QUEST_POWER_JOBS = new Map(), beatQuestPowerPic = (k) => BEAT_QUEST_POWER_PICS.get(k) || null;
const beatQuestPowerLoad = (g, names, z = 0.7) => { if (!BEAT_QUEST_POWER_JOBS.has(g)) BEAT_QUEST_POWER_JOBS.set(g, (async () => { const D = BEAT_QUEST_POWER_SHEETS[g], im = D && await msxFxLoadImg(D.src); if (!im) { BEAT_QUEST_POWER_JOBS.delete(g); return; } const L = names.filter((k) => D.sprites[k]), pos = []; let x = 0, y = 0, row = 0, W = 0; for (const k of L) { const w = Math.round(D.sprites[k][2] * z), h = Math.round(D.sprites[k][3] * z); if (x + w > 760) { x = 0; y += row + 2; row = 0; } pos.push([k, x, y, w, h]); x += w + 2; W = Math.max(W, x); row = Math.max(row, h); }
  const cv = msxFxCanvas(W, y + row, (c) => { c.imageSmoothingQuality = 'high'; pos.forEach(([k, a, b, w, h]) => c.drawImage(im, ...D.sprites[k], a, b, w, h)); }); pos.forEach(([k, ...r]) => BEAT_QUEST_POWER_PICS.set(k, { im: cv, r })); })()); return BEAT_QUEST_POWER_JOBS.get(g); };
// 技の行に run: 'Tiger' とある技は、合体技の四つ足の走り(beatQuestRunKit)の姿勢のうち、poses: ['dash', 'clawUp' …] に書いた物を、その子の色で焼いておく。色が変わった時だけ焼き直す
//   姿勢 = [走りの1周の中の時, { beatQuestRunKit の run に渡す物(pose … 39-beat-quest-tiger-side.jsx の姿勢の名前)}, 横のずれ, 縦のずれ]。面は 480×440(足もと 230,390)で、背の高さは 280
//   dash0〜7 … 走りの1周を8つに分けた絵。縮む・のびるを、足で地面をけりながら繰り返す。振り付けでは 'dash' と書けば、時刻に合わせて順に出る(beat-quest-kit.js の track)
const BEAT_QUEST_RUN_POSES = Object.freeze({
  run0: [0, { pose: 'crouch', look: 'side' }], run1: [0.27, {}], run2: [0.4, {}], run3: [0, { pose: 'brace', look: 'side' }], ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`dash${i}`, [i / 8, { look: 'growl' }]])),
  ...Object.fromEntries(Object.entries({ stand: 'stand', turn: 'turn', crouch: 'crouch', brace: 'brace', leap: 'leap', ram: 'ram', clawUp: 'claw', clawMid: 'clawMid', clawDn: 'clawDn', punchF: 'punchF', punchN: 'punch', bite: 'bite', biteIn: 'biteIn', upper: 'upper', howl: 'howl', roar: 'roar', ball: 'ball', kick: 'kick', kickUp: 'kickUp' }).map(([k, pose]) => [k, [0, { pose }]])),
});
// まわりの空きを切り落とす。box = 480×440 の中の [左, 上, 幅, 高さ](絵を置く面は広さが決まっているので、空きを持ち込まない)
const BEAT_QUEST_POSE_ROOM = Object.freeze([90, 40, 80, 40]); // のけぞる・立ち上がる姿勢は、しっぽの先・耳・前足の爪が 480×440 からはみ出す。左・上・右・下にこれだけ広げて焼き、箱と口の場所は元の数のまま覚える(はみ出した分は負の数)
const beatQuestPoseTrim = (cv, left = 0, top = 0) => { const W = cv.width, H = cv.height, all = { im: cv, r: [0, 0, W, H], box: [-left, -top, W, H] }; try { const d = cv.getContext('2d').getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 6) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 <= x0 || y1 <= y0) return all; x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); const w = Math.min(W, x1 + 3) - x0, h = Math.min(H, y1 + 3) - y0, im = msxFxCanvas(w, h, (g) => g.drawImage(cv, -x0, -y0)); cv.width = cv.height = 1; return { im, r: [0, 0, im.width, im.height], box: [x0 - left, y0 - top, w, h] }; } catch (e) { return all; } };
let beatQuestRunJob = null; const BEAT_QUEST_RUN_JOBS = new Map() /* 武器を持ち替えながら技を出すと毎回焼き直すので、2つまで残す */, beatQuestRunPics = (m, more = [], arm = null) => { const F9 = arm && beatQuestGripForm(arm.sp, arm.form), held = F9 && (arm.tech || F9.how === 'wear') ? arm : null /* 体の技の間、口の武器は足もとに置く */, worn = BEAT_QUEST_WEAR_IN.of ? BEAT_QUEST_WEAR_IN.of(m) : null /* 装備の見た目(39-beat-quest-wear.jsx) */, key = JSON.stringify([m.sp, m.colors || null, held && held.key, ...(worn ? [worn.key] : [])]); const old = BEAT_QUEST_RUN_JOBS.get(key); if (old && beatQuestRunJob !== old) { beatQuestRunJob = old; old.pics.forEach((v, n) => BEAT_QUEST_POWER_PICS.set(n, v)); BEAT_QUEST_RUN_JOBS.delete(key); BEAT_QUEST_RUN_JOBS.set(key, old); } if (!beatQuestRunJob || beatQuestRunJob.key !== key) { const J = beatQuestRunJob = { key, pics: new Map(), got: new Map(), kit: beatQuestExArt.mon(m).then((o) => (o ? { o, X: beatQuestStageArt({ scene: {}, team: [{ art: o }], sheets: {} }) } : null)).then(async (k) => { if (k && held) k.hold = await BEAT_QUEST_HOLD.rig(k.X, k.o, held); if (k && worn) { await BEAT_QUEST_WEAR_IN.ready(worn); k.gear = BEAT_QUEST_WEAR_IN.side(m.sp, worn.base, worn); } return k; }), last: Promise.resolve() }; BEAT_QUEST_RUN_JOBS.set(key, J); while (BEAT_QUEST_RUN_JOBS.size > 2) BEAT_QUEST_RUN_JOBS.delete(BEAT_QUEST_RUN_JOBS.keys().next().value); J.kit.catch(() => { BEAT_QUEST_RUN_JOBS.delete(key); if (beatQuestRunJob === J) beatQuestRunJob = null; }); }
  const J = beatQuestRunJob, [PX, PY, PR, PB] = BEAT_QUEST_POSE_ROOM, one = (n) => { if (!J.got.has(n)) { const P = BEAT_QUEST_RUN_POSES[n]; J.got.set(n, J.last = J.last.then(async () => { const k = await J.kit; if (!k) return false; let spot = null; const cv = msxFxCanvas(480 + PX + PR, 440 + PY + PB, (g) => { const R = beatQuestRunKit({ g, X: k.X }), x = 230 + (P[2] || 0), y = 390 + (P[3] || 0); R.run(k.o, m.sp, x + PX, y + PY, 280, P[0], { ...P[1], hold: k.hold, gear: k.gear }); if (k.hold && k.hold.mouth) spot = R.at(k.o, m.sp, x, y, 280, P[0], P[1]); });
    const pic = { ...beatQuestPoseTrim(cv, PX, PY), ...(spot ? { fang: k.hold.fang, front: spot.front, ...(spot.front ? { M: BEAT_QUEST_GRIP_KIDS.Tiger.M, hm: beatQuestMouthMat(spot.head, 0.98 * 280 / k.X.boxOf(m.sp)[3], [505, 318]) } : { M: [0, 0], hm: beatQuestMouthMat(spot.mouth, 280 / k.X.boxOf(m.sp)[3]) }) } : {}) }; J.pics.set(n, pic); if (beatQuestRunJob === J) BEAT_QUEST_POWER_PICS.set(n, pic); await new Promise((r) => setTimeout(r, 0)); return true; }).catch(() => false)); } return J.got.get(n); };
  return Promise.all(beatQuestPoseNames(more).map(one)).then((L) => { const ok = L.every(Boolean); if (!ok) { BEAT_QUEST_RUN_JOBS.delete(J.key); if (beatQuestRunJob === J) beatQuestRunJob = null; } return ok; }); };
// くわえる所 [横, 縦, 頭の向き](正面の顔は、頭のまん中と、立ち絵の中のその場所 [u, v])→ 口の武器を描く行列(立ち絵の座標は左向き・姿勢の絵は右向きなので、左右を返す)。k = 立ち絵から姿勢の絵への大きさ
const beatQuestMouthMat = ([x, y, r], k, [u, v] = [0, 0]) => { const c = k * Math.cos(r), s = k * Math.sin(r); return [-c, -s, -s, c, x + c * u + s * v, y + s * u - c * v]; };
// 'dash' は走りの8枚に広げる。立ち絵との替わり目(turn)は、いつも要る
const beatQuestPoseNames = (L) => [...new Set(['turn', ...L.flatMap((n) => (n === 'dash' ? Array.from({ length: 8 }, (_, i) => `dash${i}`) : [n]))])].filter((n) => BEAT_QUEST_RUN_POSES[n]);
const BEAT_QUEST_POWER_USE = { fire: ['pwFire0', 'pwFire2', 'pwFire4', 'pwFire6', 'pwFire8', 'pwFire10', 'pwHeat', 'pwSmoke0', 'pwSpark'],
  hit: ['pwStar', 'pwShock', 'pwDust0', 'pwDust1', 'pwDust2', 'pwDust3', 'pwDust4', 'pwDust5', 'pwDust6', 'pwDust7', 'pwRock0', 'pwRock1', 'pwRock2', 'pwRock3'], starV: ['pwStarV', 'pwShockV'], starB: ['pwStarB', 'pwShockB'],
  boltY: ['pwBoltY0', 'pwBoltY1', 'pwBoltY2', 'pwBoltY3', 'pwArcY0', 'pwArcY1', 'pwArcY2', 'pwCrawlY0', 'pwCrawlY1', 'pwCrawlY2'], boltV: ['pwBoltV0', 'pwBoltV1', 'pwBoltV2', 'pwArcV0', 'pwArcV1', 'pwArcV2', 'pwCrawlV0', 'pwCrawlV1', 'pwCrawlV2'],
  glassB: ['pwCrackB0', 'pwCrackB1', 'pwCrackB2', ...Array.from({ length: 15 }, (_, i) => `pwShardB${i}`)],
  beamV: ['pwBeamV0', 'pwBeamV1', 'pwBeamV2', 'pwBeamV3', 'pwSplashV0', 'pwSplashV1', 'pwSplashV2'],
  starM: ['pwStarM', 'pwShockM'], starR: ['pwStarR', 'pwShockR'], beamY: ['pwBeamY0', 'pwBeamY1', 'pwBeamY2', 'pwBeamY3', 'pwSplashY0', 'pwSplashY1', 'pwSplashY2'], beamB: ['pwBeamB0', 'pwBeamB1', 'pwBeamB2', 'pwBeamB3', 'pwSplashB0', 'pwSplashB1', 'pwSplashB2'], beamR: ['pwBeamR0', 'pwBeamR1', 'pwBeamR2', 'pwBeamR3', 'pwSplashR0', 'pwSplashR1', 'pwSplashR2'] };
// 敵の番は、どの技でも守りの玉と当たりに共通の「当たり」の絵を使う。技ごとに足す物(紫の星・光線など)は、振り付けの power に組の名前を書く
const beatQuestFoeHitLoad = (more = []) => Promise.all(['hit', 'glassB', 'starB', ...more].map((g) => beatQuestPowerLoad(g, BEAT_QUEST_POWER_USE[g])));
// 切り裂いた跡1本(左から右へ走る・部品の絵を焼く時に使う)。両端は針のように細く、ふちは炎のように毛羽立つ。外のにじみ → 濃い色 → うすい色 → 白い芯。頭(右)ほど明るい
//   P = [始まり, 曲げる点, 終わり]・w = いちばん太い所の半分・sd = 毛羽の形。爪あと・刃の跡(beat-quest-tiger.js)と、炎撃の刃の跡(beat-quest-foes.js)が同じ描き方を使う
const BEAT_QUEST_RIP = Object.freeze({ violet: ['104,72,236', 'rgba(58,28,170,.55)', '#5a34e0', '#7d5cff', '#6a4af0', '#9a80ff', '#c3b2ff', '#a994ff', '#f2edff'], fire: ['236,64,16', 'rgba(170,30,8,.6)', '#e2440c', '#ff7a14', '#f86a10', '#ffa928', '#ffd45e', '#ffc84a', '#fff3c4'] });
const beatQuestRip = (x, P, w, sd, [glow, d0, d1, d2, m0, m1, m2, h0, h1] = BEAT_QUEST_RIP.violet) => { const [A, B, C] = P, at = (u) => { const v = 1 - u; return [v * v * A[0] + 2 * v * u * B[0] + u * u * C[0], v * v * A[1] + 2 * v * u * B[1] + u * u * C[1]]; }, no = (u) => { const a = at(Math.max(0, u - 0.01)), b = at(Math.min(1, u + 0.01)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, th = (u) => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.82)), 1.25), N = 46;
  const band = (z, rough, f) => { const U = [], D = []; for (let i = 0; i <= N; i++) { const u = i / N, p = at(u), n = no(u), e = th(u) * w * z, j = rough * th(u) * w * (i % 2 ? 1 : 0.12); U.push([p[0] - n[0] * (e * 0.72 + j * 0.55 * msxFxRnd(i * 3 + sd)), p[1] - n[1] * (e * 0.72 + j * 0.55 * msxFxRnd(i * 3 + sd))]); const k = j * msxFxRnd(i * 5 + sd); D.push([p[0] + n[0] * (e + k) - k * 1.1, p[1] + n[1] * (e + k)]); } x.beginPath(); [...U, ...D.reverse()].forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.fillStyle = f; x.fill(); }, g = (...k) => { const v = x.createLinearGradient(A[0], A[1], C[0], C[1]); k.forEach((c, i) => v.addColorStop(i / (k.length - 1), c)); return v; };
  for (const [z, al] of [[2.5, 0.10], [2.0, 0.14], [1.6, 0.20]]) band(z, 0, `rgba(${glow},${al})`); band(1.12, 0.9, g(d0, d1, d2)); band(0.80, 0.42, g(m0, m1, m2)); band(0.46, 0.14, g(h0, h1, '#ffffff')); band(0.24, 0, '#ffffff');
  for (let i = 0; i < 12; i++) { const u = 0.12 + 0.8 * msxFxRnd(i * 7 + sd), p = at(u), n = no(u), s = (i % 3 ? 1 : -1), o = w * (1.3 + 1.5 * msxFxRnd(i * 3 + sd)), l = w * (0.3 + 0.7 * msxFxRnd(i * 11 + sd)), X = p[0] + n[0] * o * s, Y = p[1] + n[1] * o * s; x.beginPath(); x.moveTo(X + l, Y - l * 0.35); x.lineTo(X, Y + l * 0.14); x.lineTo(X - l * 1.3, Y + l * 0.45); x.lineTo(X, Y - l * 0.16); x.closePath(); x.fillStyle = i % 2 ? h1 : m1; x.fill(); } };
// 味方の技を、ビートクエストだけの振り付けへ替える表 { 種族: [data/bout-moves/ のファイル, 技の名前…] }。サクセスの振り付け(公開中)は変えない。敵として出る時は、今までの振り付けのまま
//   ファイルの中の名前は 'bq:種族・技の名前'(同じ名前の技が、ほかの子とぶつからないように)
const BEAT_QUEST_BOUT_OWN = Object.freeze({
  Tiger: ['beat-quest-tiger', '体当たり ひっかき ワンツー かみつき コンビネーション 雷撃 超雷撃 雷撃コンボ 落雷共鳴 冷気弾 ブリザード 突き刺し 終狼咆哮 影撃 空中回転アタック ライジングブースト 氷雷突殺 火の粉蹴り 焔の大狼 月割り一文字 終狼氷刃 餓狼月食 流星大突き刺し 稲妻千裂爪 万雷山割り 月輪大回転 影撃乱舞 群狼連携斬 大氷河城壁 無制限ワンツー'.split(' ')], // 終わりの3つは、熟練の技のランク5(モッチー・スエゾーも同じ)
  Mocchi: ['beat-quest-mocchi', 'もんた もちき ガッチョ ガッチャー 超ガッチョ さくら吹雪 枝垂ざくら 宵闇ざくら ぺろりん ローリンモッチ 超ローリンモッチ もっちゃん もっさま もっさまん モッチ砲 大モッチ砲 超モッチ砲 超ガッチョ千発 もんた祭り大花火 もっさま山くずし 天下満開ざくら 月までモッチ砲 もちき流れ星 満月もっちゃん 大横綱もっさん 天地割りガッチャー 無限ローリンモッチ'.split(' ')],
  Mitarashi: ['beat-quest-mocchi', 'もんた もちき ガッチョ ガッチャー 超ガッチョ さくら吹雪 枝垂ざくら 宵闇ざくら ローリンモッチ 超ローリンモッチ もっちゃん もっさま もっさまん モッチ砲 大モッチ砲 超モッチ砲'.split(' ')], // ぺろりんは、口をあける絵が無いので今までのまま
  Suezo: ['beat-quest-suezo', 'ツバはき しっぽアタック テレパシー かみつき キッス なめる 熱視線 ベロビンタ 歌う 食う 超熱視線 サイコキネシス クロノキネシス ラブインパクト 目玉はき流星群 瞬間移動なめ回し 大目玉熱視線 マッハしっぽドリル 電光石火かみつき サイコ大観覧車 真剣勝負ベロビンタ 永遠クロノキネシス ラブラブインパクト 行方不明テレポート フルコース食う'.split(' ')], // テレポートは守りの技なので、この場面では出ない
});
// 熟練の技のランク5のうち、味方を助ける技(敵へは当てない)。仲間3体と敵の並ぶ舞台で、自分の動きを出す。動きは data/bout-moves/beat-quest-jkhelp*.js(名前は 'bq:種族・技の名前・助')。ここに無い助ける技は、今までの場面のまま
const BEAT_QUEST_BOUT_JKHELP = Object.freeze({ Mocchi: ['春らんまんぺろりん', 'さくら大吹雪'], Tiger: ['天地大共鳴', '狼王咆哮'], Suezo: ['全宇宙テレパシー', '宇宙まで歌う', '夢の中までキッス'] });
const beatQuestBoutHelp = (b, last) => { const m = b && last && (last.k === 'heal' || beatQuestIsHelp(last)) ? b.members[last.i] : null, g = m && Object.hasOwn(BEAT_QUEST_BOUT_JKHELP, m.sp) && BEAT_QUEST_JUKUREN_TECH_ID.exec(String(last.id || '')), n = g && g[2] === '5' ? beatQuestJukurenTech(m.sp, g[1], 5).name : ''; return n && BEAT_QUEST_BOUT_JKHELP[m.sp].includes(n) ? n : ''; };
const beatQuestBoutOwnFile = (v) => { if (v && v[1].endsWith('・助')) return 'beat-quest-jkhelp'; const O = v && Object.hasOwn(BEAT_QUEST_BOUT_OWN, v[0]) ? BEAT_QUEST_BOUT_OWN[v[0]] : null; return O && v[1].startsWith(`bq:${v[0]}・`) ? O[0] : ''; };
// 敵の技と、ボスの体の部品(beat-quest-foe-body.js。敵の技の行にかぶせるので、後に読む)と、仕上げの技(beat-quest-foe-shiage.js)
const beatQuestFoesLoad = () => msxFxLoadFile('beat-quest-foes').then((ok) => (ok ? msxFxLoadFile('beat-quest-foe-body').then(() => msxFxLoadFile('beat-quest-foe-shiage')).then(() => ok) : ok));
const beatQuestBoutBqLoad = (v) => beatQuestFoesLoad().then((ok) => { const f = beatQuestBoutOwnFile(v); return f ? Promise.all([msxFxLoadMoves(v[0]), msxFxLoadFile('beat-quest-kit')]).then(() => (f === 'beat-quest-jkhelp' ? msxFxLoadFile(BEAT_QUEST_BOUT_OWN[v[0]][0]) /* 体を描く道具は、その子の攻撃の技のファイルの物 */ : ok)).then(() => msxFxLoadFile(f)).then((r) => (f === 'beat-quest-jkhelp' ? msxFxLoadFile(`${f}-${MSX_FX_FAMILY[v[0]]}`) : r)) : msxFxLoadFile('beat-quest-kit').then(() => (v[1] === 'bq:クロノキネシス' ? msxFxLoadMoves(v[0]).then(() => msxFxLoadFile('beat-quest-suezo')) /* 時計の絵は、スエゾーの技と同じ物 */ : ok)); /* もとの振り付けの部品と、共通の道具(beat-quest-kit.js)を使うので、そちらを先に読む */ });
// 味方の技は sheets: ['fire'] のように、読む組だけを書く。敵の技は上の共通の当たりと、power の組・切り出す絵(art)
const beatQuestBoutLoad = (v) => Promise.all([msxFxLoadMoves(v[0]), v[1].startsWith('bq:') ? beatQuestBoutBqLoad(v) : null]).then((r) => { const row = msxFxMoveOf(v[0], v[1]), own = row && v[1].startsWith('bq:') && !row.sheets; return Promise.all([...((row && row.sheets) || []).map((g) => beatQuestPowerLoad(g, BEAT_QUEST_POWER_USE[g])), ...(own ? [beatQuestFoeArtLoad(row), beatQuestFoeHitLoad(row.power)] : [])]).then(() => r); });
// 敵の元の立ち絵(大きい方)から切り出す持ち物。振り付けの art = { 絵の名前: { src 絵の場所を返す関数, b 四角, p 輪郭 } }。何枚かを組み合わせて1枚に作る時は { src 絵の場所の並びを返す関数, size [幅, 高さ], draw(面, 絵の並び) }。絵は描き足さない。読めない時は、その絵だけ出ない
const beatQuestFoeArtLoad = (row) => Promise.all(Object.entries((row && row.art) || {}).map(async ([k, o]) => { if (MSX_FX_TEX[k]) return; if (o.draw) { const ims = await Promise.all(o.src().map(msxFxLoadImg)); if (ims.some((im) => !im) || MSX_FX_TEX[k]) return; const cv = msxFxCanvas(...o.size, (x) => { x.imageSmoothingQuality = 'high'; o.draw(x, ims); }); MSX_FX_TEX[k] = [cv.width, cv.height, (x) => x.drawImage(cv, 0, 0)]; return; } const im = await msxFxLoadImg(o.src()); if (!im || MSX_FX_TEX[k]) return; const cv = msxFxCutItem(im, o); MSX_FX_TEX[k] = [cv.width, cv.height, (x) => x.drawImage(cv, 0, 0)]; }));
// 全体の技で、一緒に受ける子がどこにいるか(振り付けが、1体ずつを狙う時に読む)。舞台を作る時に入れ替える
const BEAT_QUEST_BOUT_MATES = { list: [], base: null /* 狙われた子の [横, 足もと, 高さ](画面が寄る前)。寄った時の、ほかの子の場所を出すのに使う */ };
// 振り付けの時刻 m が、当たってから本当は何msか(舞台の速さの合わせ方と同じ計算)。1体ずつ順に当てる技で、一緒に受ける子のよろける時をそろえる
const beatQuestBoutRealMs = (row, m, len, guard) => { const tail = Math.min(1, Math.max(0.45, len / (row.len || 1050))); return m * tail + (row.stop || 0) * tail * (guard ? 0.6 : 1) * 0.9; };
// 演奏でどれだけ防いだか → 守りの壁。2 みごとに受けた・1 受けた・0 割れる / null 壁を張っていない(応援の番など)
const beatQuestFoeGuardLv = (last) => (last.pre ? null : last.rate >= 90 ? 2 : last.rate >= 60 ? 1 : 0);
// 技 → 舞台の振り付け [種族, 技の名前, 借り物か]。無ければ null
// 初めの一撃と上位の大技を区別する。専用の動きがある名前はそのまま使う。
const BEAT_QUEST_ARM_MOTION = Object.freeze({
  Tiger: {
    knuckle: 'ワンツー 雷撃コンボ 氷雷突殺 ライジングブースト'.split(' '),
    spear1: '冷気弾 体当たり 雷撃コンボ 氷雷突殺'.split(' '),
    spear2: 'ひっかき 空中回転アタック 氷雷突殺 突き刺し'.split(' '),
    spear3: 'ひっかき 冷気弾 雷撃 ブリザード'.split(' '),
    axe1: '体当たり 火の粉蹴り bq:炎撃 焔の大狼'.split(' '), // 2つめから先は、名前どおりの炎の動き(火の粉蹴り・炎撃・焔の大狼)
    axe: '体当たり ワンツー 超雷撃 ライジングブースト'.split(' '),
    claw: 'ひっかき ワンツー コンビネーション 落雷共鳴'.split(' '),
    katana: 'ひっかき 影撃 超雷撃 氷雷突殺'.split(' '),
    scythe: 'かみつき 影撃 雷撃コンボ 終狼咆哮'.split(' '),
    chakram: '冷気弾 影撃 空中回転アタック ブリザード'.split(' '),
    greatsword: '体当たり かみつき 空中回転アタック 終狼咆哮'.split(' '),
    dagger: 'ひっかき 影撃 雷撃コンボ 氷雷突殺'.split(' '),
    default: '体当たり ワンツー コンビネーション ライジングブースト'.split(' '),
  },
  Mocchi: {
    cannon: 'モッチ砲 大モッチ砲 宵闇ざくら 超モッチ砲'.split(' '),
    knuckle: 'ガッチョ もっちゃん もっさま もっさまん'.split(' '),
    spear1: 'もんた ローリンモッチ 超ローリンモッチ 超モッチ砲'.split(' '),
    spear2: 'もんた もちき モッチ砲 大モッチ砲'.split(' '),
    spear3: 'もちき ぺろりん ローリンモッチ 超ローリンモッチ'.split(' '),
    sword: 'もんた ガッチョ ガッチャー 超ガッチョ'.split(' '),
    stick: 'もんた さくら吹雪 枝垂ざくら 宵闇ざくら'.split(' '),
    chakram: 'ローリンモッチ ガッチャー 超ローリンモッチ 超モッチ砲'.split(' '),
    hammer: 'もちき もっちゃん もっさま もっさまん'.split(' '),
    default: 'もんた もちき もっさま もっさまん'.split(' '),
  },
  Suezo: {
    cannon: 'ツバはき 熱視線 超熱視線 超熱視線'.split(' '),
    mirror: 'テレパシー キッス 歌う 食う'.split(' '),
    spear1: 'ツバはき なめる ベロビンタ 超熱視線'.split(' '),
    spear2: 'ツバはき 熱視線 超熱視線 ベロビンタ'.split(' '),
    spear3: 'しっぽアタック ツバはき なめる 食う'.split(' '),
    staff: '熱視線 テレパシー サイコキネシス ラブインパクト'.split(' '),
    sword: 'なめる しっぽアタック 熱視線 超熱視線'.split(' '),
    whip: 'ツバはき なめる ベロビンタ 超熱視線'.split(' '),
    dagger: 'ツバはき かみつき ベロビンタ 熱視線'.split(' '),
    baton: 'テレパシー 歌う サイコキネシス ラブインパクト'.split(' '),
    hammer: 'しっぽアタック かみつき サイコキネシス 食う'.split(' '),
    chakram: 'テレパシー キッス サイコキネシス クロノキネシス'.split(' '),
    default: 'しっぽアタック テレパシー 熱視線 クロノキネシス'.split(' '),
  },
});
const beatQuestArmMotion = (sp, name) => {
  if (typeof BEAT_QUEST_ARM_TRIAL === 'undefined') return '';
  if (!Object.hasOwn(BEAT_QUEST_ARM_MOTION, sp)) return BEAT_QUEST_ALL31_ON ? beatQuestArmAllMotion(sp, name) : ''; // 28体は 39-beat-quest-arm-all-motion.jsx
  const moves = BEAT_QUEST_ARM_MOTION[sp];
  for (const [key, series] of Object.entries(BEAT_QUEST_ARM_TRIAL[sp])) {
    const i = series.findIndex((row, j) => j >= 2 && row[0] === name);
    if (i >= 2) return (moves[key] || moves[key.slice(0, -1)] || moves.default)[i - 2];
  }
  return '';
};
const beatQuestBoutMoveOf = (sp, tech, foe, look) => { const v = beatQuestBoutMoveBase(sp, tech, foe, look), O = !foe && v && Object.hasOwn(BEAT_QUEST_BOUT_OWN, v[0]) ? BEAT_QUEST_BOUT_OWN[v[0]] : null; if (O && O[1].includes(String(tech))) return [v[0], `bq:${v[0]}・${tech}`, false]; /* 似た技を借りる名前でも、その名前の振り付けがあればそちら(氷雷突殺) */ return O && O[1].includes(v[1]) ? [v[0], `bq:${v[0]}・${v[1]}`, v[2]] : v; };
const beatQuestBoutMoveBase = (sp, tech, foe, look) => {
  const trial = !foe && beatQuestArmMotion(sp, tech); if (trial) return [sp, trial, false];
  const f = MSX_FX_FAMILY[sp], t = String(tech || ''); if (foe && BEAT_QUEST_FOE_OWN.has(`${look || sp}/${t}`)) return BEAT_QUEST_FOE_FROM[`${look || sp}/${t}`] ? [BEAT_QUEST_FOE_FROM[`${look || sp}/${t}`], `bq:${t}`, true] : [sp, `bq:${BEAT_QUEST_FOE_SAME[`${look || sp}/${t}`] || t}`, false]; if (!f) { const L = Object.hasOwn(BEAT_QUEST_BOUT_LEND, t) ? BEAT_QUEST_BOUT_LEND[t] : null; return L && foe ? [L[0], L[1], true] : null; }
  const N = BEAT_QUEST_BOUT_NEAR[f] || {}, n = foe || typeof beatQuestArmMoveFrom !== 'function' ? t : beatQuestArmMoveFrom(sp, t); /* 武器の技の新しい名前は、元にした動きで引く */ if (Object.hasOwn(N, n)) return [sp, N[n], false];
  if (f === 'mocchi' && /モッチ砲/.test(n)) return [sp, /^(大モッチ砲|モッチ砲)$/.exec(n) ? n : /大モッチ砲$/.test(n) ? '大モッチ砲' : /超|身勝手/.test(n) ? '超モッチ砲' : 'モッチ砲', false];
  if ((beatQuestTechsOf(sp) || []).some((x) => x.name === t)) return [sp, n, false]; const base = foe ? beatQuestFxBaseTech(sp, t) : ''; return base ? [sp, base, false] : [sp, n, false];
};
// この1手を舞台で描けるか。描けるなら { ally 味方の技か, sp・name 振り付け, me 味方, foe 敵, mates 一緒に受ける子 … }
// 28体の技(体験版の3体と、敵の技は今までどおり): カメラの寄りを弱めて2体と技の全体を見せ、空から見下ろす場面では、サクセスの観客席の代わりに、いまの戦いの場所の床を丸く見せる
const beatQuestBoutKid = (x) => BEAT_QUEST_ALL31_ON && x.ally && !Object.hasOwn(BEAT_QUEST_ARM_MOTION, x.me.sp);
// 28体の技の時だけの、腕の切り抜き方(サクセスは data/bout-moves/<なかま>.js の MSX_FX_LIMBS のまま)。上へ振り上げても、付け根が尖らない・すき間が出ない・ひじが垂れない形にする
//   p 腕の輪郭・o 回す所(肩のまん中)・t 手の先・e 手の割合(MSX_FX_LIMBS と同じ書き方)
//   over = 肩の板の輪郭。腕の手前に重ねるので、腕は板の奥から出る / neck = 板のかげで、回す所と腕をつなぐ岩 [太さの半分(背の割合), つなぐ長さ, 色を取る点, 回す所から絵の後ろの端まで(振り付けが絵の割合で切り分けるので、元の切り抜きと同じにする)]
const BEAT_QUEST_BOUT_LIMBS = Object.freeze({
  Golem: { p: [[0.802, 0.342], [0.754, 0.431], [0.731, 0.437], [0.733, 0.55], [0.756, 0.79], [0.80, 0.86], [0.975, 0.868], [1, 0.80], [1, 0.665], [0.936, 0.478], [0.912, 0.468], [0.916, 0.42], [0.948, 0.345], [0.938, 0.337], [0.816, 0.373]], o: [0.862, 0.292], t: [0.892, 0.80], e: 0.27,
    over: [[0.742, 0.182], [0.875, 0.183], [0.976, 0.30], [0.946, 0.342], [0.937, 0.338], [0.816, 0.375], [0.803, 0.345], [0.806, 0.305]], neck: [0.055, 0.10, [0.86, 0.40], 0.112] },
});
const beatQuestBoutLimb = (sp) => { const L = BEAT_QUEST_BOUT_LIMBS[sp]; return L ? { ...L, cut: beatQuestBoutLimbCut } : null; };
const beatQuestBoutLimbCut = (im, L) => {
  const k = msxFxCutLimb(im, { ...L, cut: null }); BEAT_QUEST_FORM.crumbs(k.body.getContext('2d'), k.body.width, k.body.height); const A = k.arm, W = im.width, H = im.height, r = L.neck[0] * H, x0 = k.back * k.len * H + 1 /* 回す所の横の位置。腕の切り口より後ろにあるので、負の数になる */, pad = Math.max(0, Math.ceil(L.neck[3] * H + 1 - x0)), cy = A.height / 2, cx = x0 + pad;
  const d = im.getContext('2d', { willReadFrequently: true }).getImageData(Math.round((1 - L.neck[2][0]) * W) - 2, Math.round(L.neck[2][1] * H) - 2, 5, 5).data; let a = 0, b = 0, e = 0; for (let i = 0; i < 100; i += 4) { a += d[i]; b += d[i + 1]; e += d[i + 2]; } const col = (f) => `rgb(${[a, b, e].map((z) => Math.min(255, Math.round(z / 25 * f))).join(',')})`;
  const arm = msxFxCanvas(A.width + pad, A.height, (x) => {
    x.drawImage(A, pad, 0); x.globalCompositeOperation = 'destination-over'; for (const [z, f] of [[0.92, 1], [1, 0.6]]) { x.fillStyle = col(f); x.beginPath(); x.arc(cx, cy, r * z, Math.PI / 2, Math.PI * 1.5); x.lineTo(cx + L.neck[1] * H, cy - r * z); x.lineTo(cx + L.neck[1] * H, cy + r * z); x.closePath(); x.fill(); }
  }); A.width = A.height = 1;
  // 肩の板だけの1枚(元の立ち絵の向きのまま)
  const P = L.over.map(([u, v]) => [(1 - u) * W, v * H]), xs = P.map((v) => v[0]), ys = P.map((v) => v[1]), X0 = Math.max(0, Math.floor(Math.min(...xs)) - 2), Y0 = Math.max(0, Math.floor(Math.min(...ys)) - 2), X1 = Math.min(W, Math.ceil(Math.max(...xs)) + 2), Y1 = Math.min(H, Math.ceil(Math.max(...ys)) + 2);
  const over = msxFxCanvas(X1 - X0, Y1 - Y0, (x) => { x.translate(-X0, -Y0); x.filter = 'blur(.7px)'; x.beginPath(); P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fill(); x.filter = 'none'; x.globalCompositeOperation = 'source-in'; x.drawImage(im, 0, 0); });
  return { ...k, arm, len: k.len + pad / H, back: cx / (k.len * H + pad), over: { im: over, box: [X0 / W, Y0 / H, X1 / W, Y1 / H] } };
};
// 振り付けが自分で体を描いて動く技の、体の届く所(39-beat-quest-bout-room.jsx の表)。舞台が、横画面で体の切れない所まで引く(56-monsuc-boutfx-stage.jsx の autoPull)
const beatQuestBoutRoom = (f, name) => { const T = typeof BEAT_QUEST_BOUT_SPACE === 'object' ? BEAT_QUEST_BOUT_SPACE[`${f}/${name}`] : null, of = (v) => v.trim().split(' ').map((x) => x.split(':').map(Number)); return T ? Object.fromEntries(T.split('|').map((v) => [{ u: 'up', b: 'back', f: 'fore', U: 'up2', B: 'back2', F: 'fore2', s: 'sky' }[v.trim()[0]], of(v.trim().slice(1))])) : null; };
const BEAT_QUEST_BOUT_DOME = { im: null, was: null }; // im … いまの場所の背景(ある間だけ床を描く)・was … サクセスの会場の描き方(絵の表の skyDome を1度だけ包む)
const beatQuestBoutDome = async (row, src) => {
  if (!msxFxTexNeeds(row).includes('skyDome')) { BEAT_QUEST_BOUT_DOME.im = null; return; } BEAT_QUEST_BOUT_DOME.im = await msxFxLoadImg(src); const T = MSX_FX_TEX.skyDome; if (!T || BEAT_QUEST_BOUT_DOME.was) return;
  BEAT_QUEST_BOUT_DOME.was = T[2]; T[2] = (x, ...r) => { const im = BEAT_QUEST_BOUT_DOME.im; if (!im) return BEAT_QUEST_BOUT_DOME.was(x, ...r); const [W, H] = T, w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, cx = W / 2, cy = H * 0.42, a = W * 0.44, b = H * 0.29, el = (y, k) => { x.beginPath(); x.ellipse(cx, y, a * k, b * k, 0, 0, 7); };
    const rim = x.createLinearGradient(cx - a, 0, cx + a, 0); [[0, '#0c0a14'], [0.5, '#4a4250'], [1, '#0a0810']].forEach(([p, c]) => rim.addColorStop(p, c)); for (let i = 9; i > 0; i--) { el(cy + i * H * 0.018, 1 - i * 0.012); x.fillStyle = rim; x.fill(); } /* 床の厚み */
    x.save(); el(cy, 1); x.clip(); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, h * 0.78, w, h * 0.22, cx - a, cy - b, a * 2, b * 2); const g = x.createRadialGradient(cx, cy, 4, cx, cy, a); [[0, 'rgba(255,236,190,.34)'], [0.55, 'rgba(255,220,160,.06)'], [1, 'rgba(8,4,18,.62)']].forEach(([p, c]) => g.addColorStop(p, c)); x.fillStyle = g; x.fillRect(0, 0, W, H); x.restore(); el(cy, 0.995); x.strokeStyle = 'rgba(255,238,200,.42)'; x.lineWidth = 1.4; x.stroke(); };
};
// モッチーが桜もちの形に丸くなる4つ(社長 r1223-735・736)。手に武器を持って出す技(wa:)は、持てる手が要るので全身の版のまま。武器の表示を切っていて手に出ない時は、素の技と同じ丸い版
const BEAT_QUEST_BOUT_MARU = new Set(['もっちゃん', 'もっさま', 'ローリンモッチ', '超ローリンモッチ'].map((n) => `bq:Mocchi・${n}`)), beatQuestBoutMaru = (mv, me, id) => (mv && BEAT_QUEST_BOUT_MARU.has(mv[1]) && !(beatQuestArmHand(id) && typeof BEAT_QUEST_WIELD === 'object' && BEAT_QUEST_WIELD.of(me, String(id))) ? [mv[0], `${mv[1]}・丸`, mv[2]] : mv);
const beatQuestBoutOf = (b, last) => {
  const help = beatQuestBoutHelp(b, last); if (!b || !b.foe || !last || (!help && (beatQuestIsHelp(last) || (last.k !== 'ally' && last.k !== 'foe'))) || typeof msxFxEngine !== 'function') return null;
  const o = beatQuestFxOf(b, last), ally = last.k === 'ally' || !!help, every = !ally && last.target === 'all', up = b.members.map((m, i) => i).filter((i) => (!ally && Array.isArray(last.h0) ? last.h0[i] : b.members[i].hp) > 0 && ALL_PLAYER_MONSTERS[b.members[i].sp]); /* 敵の技は、当たる前に立っていた子(この技で倒れる子も写す) */
  const front = every ? (up.includes(1) ? 1 : up[0] || 0) : ally ? last.i : Math.max(0, last.aim | 0), me = b.members[front]; if (!me || !ALL_PLAYER_MONSTERS[me.sp]) return null;
  const like = ally ? beatQuestJukurenLike(me.sp, last.id) : '' /* 熟練の技は、同じ武器の技の動きと音を借りる */, mv0 = help ? [o.sp, `bq:${o.sp}・${help}・助`, false] : beatQuestBoutMoveOf(o.sp, like || o.tech, !ally, b.foe.look), mv = ally ? beatQuestBoutMaru(mv0, me, last.id) : mv0; if (!mv) return null;
  // 新しい武器の技は、効果の見え方(39-beat-quest-aura.jsx)を重ねる。とどめは「撃破!」を見せる場面なので重ねない
  const aura = help ? { ids: [], team: true } : ally && beatQuestArmHand(last.id) && !beatQuestSceneKo(b, last) ? beatQuestAuraPick((like ? beatQuestJukurenAura(last.id) : last.fx || []).filter((k) => k !== 'longBuff' || b.members.some((m) => m.hp > 0 && Object.keys(m.ab || {}).length))) : null, /* 延ばす強化が1つも無い時は「延びた」と出さない */ rise = aura && aura.ids.includes('revive') ? Number(b.rv) : -1, rest = aura && aura.team ? up.filter((i) => i !== front).slice(0, 2) : [], side = rest.map((i) => b.members[i]);
  return { ...o, ally, me, help, crew: help ? [front, ...rest] : [] /* 写す味方の番号(出す子・仲間) */, techId: last.id, tech: help || like || last.tech, mv: help || like || o.tech, aura, risen: rest.includes(rise) ? `A${rest.indexOf(rise) + 1}` : rise === front ? 'A0' : '', sp: mv[0], name: mv[1], plain: mv[2], foe: b.foe, foeSrc: beatQuestFoeImg(b.foe), guard: ally ? null : beatQuestFoeGuardLv(last), brace: !ally && (last.quirk || []).includes('brace') /* 大技を受け止めた: 弾き返す(39-beat-quest-foe-look.jsx) */, mates: aura ? side : every ? up.filter((i) => i !== front).slice(0, 2).map((i) => b.members[i]) : [], seats: ally ? [] : [front, ...(every ? up.filter((i) => i !== front).slice(0, 2) : [])] };
};
// 絵のまわりの空きと、並べた時の大きさ。小さな数だけを覚える(絵は持たない)
const BEAT_QUEST_BOUT_GEO = new Map();
const beatQuestBoutGeo = (sp, colors, src) => {
  const key = JSON.stringify([sp, colors, src]); if (BEAT_QUEST_BOUT_GEO.has(key)) return BEAT_QUEST_BOUT_GEO.get(key);
  const v = { ok: false, w: 1, h: 1, box: [0, 0, 1, 1], src: src || msaStandSrc(sp), tall: 60 };
  v.job = (async () => { const im = src ? await msxFxLoadImg(src) : await msxFxDyedImg(sp, msaStandSrc(sp), colors), t = msxFxTrim(im, 64); if (!t) { BEAT_QUEST_BOUT_GEO.delete(key); return v; } t.im.width = t.im.height = 1; const z = monsterStageFit(sp, 60, 63); Object.assign(v, { w: t.w, h: t.h, box: t.box, src: im.src || v.src, tall: (z ? z.h : 60) * t.ratio, ok: true }); return v; })();
  BEAT_QUEST_BOUT_GEO.set(key, v); return v;
};
const beatQuestBoutGeos = (x) => { const c = (m) => beatQuestBoutGeo(m.sp, Array.isArray(m.colors) && m.colors.some(Boolean) ? m.colors : null, ''), M = (x.mates || []).map(c), A = c(x.me), B = beatQuestBoutGeo(x.foe.sp, null, x.foeSrc), L = [A, B, ...M]; return { A, B, M, team: !!(x.aura && x.aura.team), help: !!x.help, ok: L.every((v) => v.ok), job: Promise.all(L.map((v) => v.job)) }; };
// 立ち位置: 左に味方・右に敵。敵は体の差を縮めつつ、少し大きく。横幅に収める
const beatQuestBoutPlace = (W, H, g, far, boss) => {
  if (g.team) return beatQuestAuraPlace(W, H, g, boss);
  if (g.M && g.M.length) return beatQuestBoutPlaceAll(W, H, g, boss);
  const land = W > H, G = Math.round(H * (land ? 0.9 : 0.72)), T = land ? H * 0.5 : Math.min(H * 0.32, W * 0.68), m = Math.sqrt(g.A.tall * g.B.tall), wide = (k, h) => h * g[k].w / g[k].h;
  let hA = T * Math.pow(g.A.tall / m, 0.4), hB = T * Math.pow(g.B.tall / m, 0.4) * (boss ? 1.28 : 1.1); const gap = W * (land ? 0.14 : far ? 0.08 : -0.03), z = Math.min(1, (W * (land ? 0.8 : 0.99) - gap) / (wide('A', hA) + wide('B', hB)), H * (land ? 0.66 : 0.43) / Math.max(hA, hB)); hA *= z; hB *= z;
  const a = wide('A', hA), d = wide('B', hB), x0 = (W - a - gap - d) / 2; return { A: x0 + a / 2, B: x0 + a + gap + d / 2, hA, hB, c: W / 2, G };
};
// 全体攻撃: 左に3体(まん中の子が手前・ほかは少し奥)、右に敵
//   奥の2体は、横へ広げて置き、足もとはどの背景でも地面の上に見える高さ(手前から画面の 13% まで)にそろえる。前は 35% まで上げていて、宙に浮いて見えた(窓口 2026-12-28)
const BEAT_QUEST_BOUT_TRIO = Object.freeze({ // x … 手前・左・右(画面の幅を1)/ up … 左・右の足もとを上げる量 / box … 1体の幅の上限(手前・奥)/ tall … 高さの上限
  land: Object.freeze({ G: 0.92, x: [0.27, 0.125, 0.405], up: [0.05, 0.08], size: [0.95, 0.92], box: [0.2, 0.17], tall: 0.4 }), tall: Object.freeze({ G: 0.75, x: [0.27, 0.13, 0.4], up: [0.06, 0.115], size: [0.94, 0.88], box: [0.32, 0.25], tall: 0.19 }) });
const beatQuestBoutPlaceAll = (W, H, g, boss) => {
  const land = W > H, T = BEAT_QUEST_BOUT_TRIO[land ? 'land' : 'tall'], G = Math.round(H * T.G), L = [g.A, ...g.M], wide = (v, h) => h * v.w / v.h, size = (v, k) => Math.min(H * T.tall, W * T.box[k] * v.h / v.w), hA = size(g.A, 0);
  const hB = Math.min(H * (land ? 0.7 : 0.4), W * (land ? 0.42 : 0.56) * g.B.h / g.B.w) * (boss ? 1 : 0.86);
  return { A: W * T.x[0], B: W - wide(g.B, hB) / 2 - W * 0.01, foe: 1 /* 敵の全体攻撃 */, hA, hB, c: W / 2, G, all: L.slice(1).map((v, i) => ({ id: `A${i + 1}`, x: W * T.x[i + 1], y: -H * T.up[i], h: size(v, 1) * T.size[i], w: wide(v, size(v, 1) * T.size[i]), at: 90 * (i + 1) })).reverse() };
};
// 横のダメージの数字の置き場所(社長 r1223-716「敵の近くに出す」)。受けた子の顔の外側のすぐ横を目当てに、出ている間の2体の顔・体力の帯・技の名前の札・撃破の字に重ならない所を選ぶ。1技の間は動かさない
//   場所を決め直したい技だけ、振り付けの行に bqNum を書く: 'side' 顔の外側の横(ふつう)・'up' 頭の上・'in' 2体のあいだの側・'low' 外側の足もと・'all' 味方3体と敵のあいだの下(3体に当たる敵の技は、書かなくてもこれ)・[横, 縦] 画面を1とした数字のまん中
const BEAT_QUEST_NUM_AT = Object.freeze({ side: [1, -0.35], up: [0, -1], in: [-1, -0.35], low: [1, 1.6] });
// 第1章のボスの顔(絵の透明でない所を1として [まん中の横, 縦, 顔の高さ])。images/monsters/bq-story/boss/1〜10.webp から測った。無い子は種族の表 BEAT_QUEST_EX_FACE
const BEAT_QUEST_BOSS_FACE = Object.freeze({ BqStory1: [0.45, 0.4, 0.3], BqStory2: [0.5, 0.22, 0.45], BqStory3: [0.5, 0.73, 0.3], BqStory4: [0.48, 0.15, 0.3], BqStory5: [0.5, 0.5, 0.6], BqStory6: [0.45, 0.42, 0.34], BqDrum: [0.43, 0.43, 0.62], BqBandMember: [0.42, 0.13, 0.24], BqStory9: [0.34, 0.26, 0.42], BqStory10: [0.5, 0.13, 0.24] });
const beatQuestBoutFaceOf = (m) => BEAT_QUEST_BOSS_FACE[m.look || m.sp] || BEAT_QUEST_EX_FACE[m.look] || BEAT_QUEST_EX_FACE[m.sp] || [0.5, 0.3, 0.45];
const beatQuestBoutFace = (z, [fx, fy, fh]) => { const c = Math.cos(z.spin), s = Math.sin(z.spin), dx = (fx - 0.5) * z.w * z.face, dy = (fy - 0.5) * z.h, x = dx * c - dy * s, y = dx * s + dy * c - z.h / 2, a = Math.cos(z.r), b = Math.sin(z.r); return [z.x + x * a - y * b, z.y + x * b + y * a, Math.min(fh * z.h, z.w * 1.05) * 0.46]; };
const beatQuestBoutNumSpot = ({ W, H, w, h, seats, me, to, out, at, keep, ko = false, near = null }) => {
  const L = seats.map((z) => [beatQuestBoutFace(z.to, to), beatQuestBoutFace(z.me, me)]), T = seats.slice(1, 5).map((z) => beatQuestBoutFace(z.home, to)), [hx, hy, hr] = [0, 1, 2].map((i) => T.reduce((v, f) => v + f[i], 0) / T.length), pad = 6;
  const lim = (v, a, b) => Math.max(a, Math.min(Math.max(a, b), v)), fit = (x, y) => [lim(x, w / 2 + pad, W - w / 2 - pad), lim(y, h / 2 + pad, H - h / 2 - pad)];
  if (at === 'all') return fit(0.56 * W, 0.8 * H); // 味方3体に当たる敵の技: 左に3体が並ぶので、3体と敵のあいだの下
  if (Array.isArray(at)) return fit(at[0] * W, at[1] * H);
  const [kx, ky] = BEAT_QUEST_NUM_AT[at] || BEAT_QUEST_NUM_AT.side, side = Math.max(hr, seats[2].home.w * 0.38), gx = hx + out * kx * (side + w / 2 + 4), gy = hy + (ky === -1 ? -(hr + h / 2 + 4) : ky * hr), on = (x, y, [cx, cy, r9], r = r9 * (ko ? 1.2 : 1)) => msxCl((w / 2 + r - Math.abs(x - cx)) / r / 2) * msxCl((h / 2 + r - Math.abs(y - cy)) / r / 2);
  const [tx, ty] = near || [gx, gy]; let best = null, low = 1e9;
  for (let i = 0; i <= 44; i++) for (let j = 0; j <= 22; j++) {
    const [x, y] = fit(W * i / 44, H * j / 22); let c = Math.hypot((x - tx) * (out * (x - tx) > 0 ? 0.6 : 1), (y - ty) * (y > ty && at !== 'low' && !ko ? 2 : 1.2)) / H + (at === 'in' || at === 'up' ? 0 : Math.max(0, Math.min(1, (hr * 0.8 - out * (x - hx)) / hr)) * 0.9); /* 攻め手の側へは、できるだけ逃げない */ L.forEach((f, n) => { c += (on(x, y, f[0]) + on(x, y, f[1])) * (ko ? 1.5 : n < 6 ? 0.62 : 0.2); }); /* 数字を読む間(当たってから0.4秒)を重く見る */
    for (const [l, t, r, b] of keep) { const ox = Math.min(x + w / 2, r) - Math.max(x - w / 2, l), oy = Math.min(y + h / 2, b) - Math.max(y - h / 2, t); if (ox > 0 && oy > 0) c += 3 + oy / h * 6; }
    if (c < low) { low = c; best = [x, y]; }
  }
  return best;
};
const beatQuestBoutBg = (b) => { const s = beatQuestStoryBattleBgStyle(b), m = s && /url\("([^"]+)"\)/.exec(s['--bq-ch2-battle-bg']); return m ? m[1] : 'images/ui/beat-quest-battle/battle-bg.png'; };
// 舞台の背景の置き場所。背の高い物(かかしの帽子・風車・塔)が、立っているモンスターの頭から生えて見えないように、2体のあいだか、だれもいない所へ寄せる(窓口 2026-12-28)
//   [物のまん中(絵の幅を1), 横画面で置く所, 縦画面で置く所(どちらも画面の幅を1。null = 寄せない), 横画面の拡大]。横画面は絵の横に余りが無いので、足もとを動かさずに少し大きくして余りを作る
const BEAT_QUEST_BOUT_BG_AT = Object.freeze({
  bq_wheat_maze: [0.397, 0.49, 0.6, 1.25], bq_windmill_hill: [0.392, 0.49, 0.57, 1.25], bq_watchtower: [0.375, 0.49, 0.57, 1.25], bq_village_day: [0.39, 0.47, 0.55, 1.2], bq_village_night: [0.39, 0.47, 0.55, 1.2],
  bq4_bg_hut: [0.35, 0.18, null, 1.25], bq4_bg_quarry: [0.44, 0.56, 0.57, 1.25], bq4_bg_gallery: [0.36, 0.17, null, 1.25] });
// 絵 iw×ih を、画面 W×H の外側(左右 8%・上下 4%。ゆれと寄りの余白)まで敷く時の四角 { x, y, w, h }(画面の左上が 0)
const beatQuestBoutBgRect = (src, W, H, iw, ih) => {
  const k = (/([^/]+)\.\w+(?:\?|$)/.exec(src) || [])[1], at = BEAT_QUEST_BOUT_BG_AT[k], land = W > H, to = at ? at[land ? 1 : 2] : null, zoom = to !== null && land ? at[3] : 1;
  const z = Math.max(W * 1.16 / iw, H * 1.08 / ih) * zoom, w = iw * z, h = ih * z, feet = H * (land ? 0.9 : 0.72);
  return { x: to === null ? (W - w) / 2 : Math.max(W * 1.08 - w, Math.min(-W * 0.08, W * to - at[0] * w)), y: feet - (feet - (H - h / zoom) / 2) * zoom, w, h };
};

// とどめの時、最後の一撃を当たりに重ねる技(row.ko = [縮め始め, 最後の一撃]・data/bout-moves/beat-quest-kit.js の finale)の、音の時刻
const beatQuestKoTimes = (q, row) => { if (!row.ko || !q.marks) return q; const [t0, at] = row.ko, w = (v) => (v <= t0 ? v : v >= at ? v - at : t0 + (v - t0) * -t0 / (at - t0)); return { ...q, multi: [], marks: Object.fromEntries(Object.entries(q.marks).map(([k, v]) => [k, Array.isArray(v) ? v.map(w) : w(v)])) }; };
// 連打の技の、合計の数字の積み上げ(振り付けの tally = [[時刻, そこまでの割合], …]。最後は 1)。見せ方だけで、計算と減るライフには触れない
const beatQuestBoutTally = (row, len, guard) => { if (!row.tally) return null; const L = row.tally.map(([m, v]) => [beatQuestBoutRealMs(row, m, len, guard), v]); return { steps: L, last: L[L.length - 1][0], end: L[L.length - 1][0] + 60, at: (ms) => { let a = L[0][1], out = a; for (const [t, v] of L) { if (ms < t) break; out = a + (v - a) * Math.min(1, (ms - t) / 60); a = v; } return out; } }; };
// 当たってから場面を閉じるまで(ms)
const beatQuestBoutAfter = (x, row, layer) => (layer ? layer.end - 60 : beatQuestFxLen() === 'short' ? (x.ally ? 520 : 640) : Math.max(1050, Math.min(1700, row.beam ? (row.beam.h || 0) + 650 : (row.len || 1050) + Math.min(200, row.after || 0))));
// 技を押してから戦いの画面へ戻るまで、先に焼く手を止める(演奏の画面が開くのを遅らせない・演奏中に動かさない)。焼く側は、1つ焼くごとに p を待つ
const BEAT_QUEST_BAKE_HOLD = { p: null, ok: null, on() { if (!this.p) this.p = new Promise((ok) => { this.ok = ok; }); }, off() { const f = this.ok; this.p = this.ok = null; if (f) f(); } };
// 絵を並べる面(2048角)に、技の絵が入りきらなかった時は、着けている装備の絵だけを少し粗くして組み直す(入る技は、いつもの細かさのまま)。どこまで粗くしたかは、同じ技・同じ装備の間は覚えて、2回目からは1度で組む
const BEAT_QUEST_BOUT_FIT = new Map(), BEAT_QUEST_BOUT_ROOM = Object.freeze({ 食う: 10.5, 超熱視線: 10.5, 仮面のカノン: 30 }); // ROOM … いつも足りない技の、装備の絵に使える広さ(1万画素)。先に見積もって、1度で組む(値は beat-quest-wear-room-check.js で出した)
// 次に試す細かさ。入らなかった絵の広さだけ、装備の絵の広さ area を減らす。0.05 きざみ・下げるのは、はじめが 0.2 まで・次からは 0.05 ずつ(粗くしすぎない)
const beatQuestBoutFitNext = (fit, lost, area) => { const need = lost.reduce((n, k) => n + (Array.isArray(MSX_FX_TEX[k]) ? MSX_FX_TEX[k][0] * MSX_FX_TEX[k][1] : 25600), 0), to = Math.floor(fit * Math.sqrt(Math.max(0, 1 - need / (area || 1))) * 20) / 20; return Math.round(Math.max(0.4, fit - (fit === 1 ? 0.2 : 0.05), Math.min(fit - 0.05, to)) * 20) / 20; };
const beatQuestBoutLack = (eng, row, layer) => [...msxFxTexNeeds(row), ...((layer && layer.tex) || [])].filter((k) => !eng.has(k));
const BEAT_QUEST_BOUT = (() => {
  let L = null; // いま持っている舞台 { eng, canvas, key, ready }
  const free = () => { if (L) { const l = L; L = null; l.dead = true; if (l.eng) try { l.eng.free(); } catch (e) {} l.canvas.remove(); } };
  const keyOf = (b) => { const l = b.log[b.log.length - 1]; return `${b.run ? b.run.step : ''}|${b.log.length}|${l && l.tech}`; };
  return {
    free, get held() { return !!L; }, // 演奏の間は、いつも偽(beat-quest-fx-return-measure.js が見る)
    of: (b) => (BEAT_QUEST_FX_TRIAL.pick === 'old' ? null : beatQuestBoutOf(b, b && b.log && b.log[b.log.length - 1])),
    // 戦いを開いた時: 立ち絵の大きさと、出る技の振り付け(文字だけのファイル)と音を先に読む。面は作らない
    warm(b) {
      const owner=typeof beatQuestSlotToken==='function' ? beatQuestSlotToken() : null, here=()=>!owner || beatQuestSlotCanAct(owner);
      BEAT_QUEST_BAKE_HOLD.off();
      if (!b || !b.foe || typeof msxFxLoadMoves !== 'function') return; const all = [...b.members, b.foe], names = [], own = [], maru = b.members.filter((m) => (BEAT_QUEST_BOUT_OWN[m.sp] || [])[0] === BEAT_QUEST_BOUT_OWN.Mocchi[0]).length < 2; // 丸い絵は1体分しか持てない。モッチーとミタラシが同じ組の時は、入れ替わって無駄になるので、技を出す時に焼く
      { const z = beatQuestFoeStageOf(b.foe); if (z && z.art.maru) msxFxLoadImg(z.art.maru); } // 丸くなるボスの絵(焼いてある1枚)も、先に受け取っておく
      const foeSrc = beatQuestFoeImg(b.foe); b.members.forEach((me) => { if (ALL_PLAYER_MONSTERS[me.sp]) beatQuestBoutGeos({ me, foe: b.foe, foeSrc }); }); msxFxLoadImg(beatQuestBoutBg(b));
      all.forEach((m) => (m.techs || []).forEach((id) => { const t = beatQuestShownTech(b, m, id), v = t && beatQuestBoutMoveOf(m.sp, t.name, m === b.foe, m.look); if (v) { const w = beatQuestBoutLoad(v).then(() => { if (!here()) return; const r9 = m === b.foe ? null : maru ? beatQuestBoutMaru(v, m, id) : v, row = r9 && msxFxMoveOf(r9[0], r9[1]); if (row && row.run) beatQuestRunPics(m, row.poses, beatQuestBoutArm({ techId: id, ally: true, name: v[1] }, m, true, row)); else if (row && row.prep) row.prep(m); /* 丸くなる技は、丸い版の用意(丸い絵を焼く)まで */ }); /* 体の絵は、ここで1枚ずつ先に焼いておく(技を出す時に焼くと、遅い端末で場面が間に合わない) */ if (beatQuestBoutOwnFile(v)) own.push(w); names.push(`${MSX_FX_FAMILY[v[0]]}/${v[1]}`); } }));
      b.members.forEach((m) => Object.keys(m.wt || {}).forEach((id) => { const t = beatQuestTechById(m.sp, id, m), v = t && beatQuestBoutMoveOf(m.sp, t.name, false, m.look); if (v) beatQuestBoutLoad(v).then(() => { if (!here()) return; const row = msxFxMoveOf(v[0], v[1]); if (row && row.run) beatQuestRunPics(m, row.poses, beatQuestBoutArm({ techId: id, ally: true, name: v[1] }, m, true, row)); }); })); // 武器の技も、体を焼く物(炎撃など)は先に
      beatQuestFoeHitLoad(); Promise.all([beatQuestFoesLoad(), ...own]).then(() => { if (!here()) return; beatQuestFoeOwnSeLoad(names); beatQuestSeAfter(() => here() && MonsucBoutSe.open(names.map(beatQuestBoutSeName), true)); }); beatQuestSeAfter(() => here() && MonsucBoutSe.open(names, true)); // 鳴らすのは技と守りの音だけ。当たりの音(39-beat-quest-fx-se.jsx)を読み終えてから
    },
    // 1つの技に要る音 / どの技でも使う守りの音(ファイルの名前)。39-beat-quest-fx-se.jsx の beatQuestSePlayKeep が使う
    seOf(b, m, id) {
      const t = beatQuestShownTech(b, m, id), v = t && typeof msxFxEngine === 'function' ? beatQuestBoutMoveOf(m.sp, t.name, m === b.foe, m.look) : null; if (!v) return [];
      const own = v[1].startsWith('bq:') ? (MSX_FX_MOVES.bqfoe || {})[v[1]] : null; return [...MonsucBoutSe.needOf([beatQuestBoutSeName(`${MSX_FX_FAMILY[v[0]]}/${v[1]}`)], true).map(MonsucBoutSe.src), ...((own && own.se) || []).map((x) => `audio/se-${x[1]}.mp3`), ...beatQuestHitSeNeed(v, t.name, m === b.foe, ((m.wt || {})[id] || {}).form)];
    },
    seBase: () => [...BEAT_QUEST_BRACE_REEL.se.map((v) => v[1]), ...MonsucBoutSe.needOf([], true).map(MonsucBoutSe.src), ...Object.values(BEAT_QUEST_FOE_GUARD_SE).flat().map((x) => `audio/se-${x[0]}.mp3`)],
    // 舞台を作り始める。host の大きさで1回だけ
    open(b, W, H) {
      BEAT_QUEST_BAKE_HOLD.off();
      const key = keyOf(b); if (L && L.key === key) return; free(); const x = this.of(b); if (!x) return;
      const l = L = { key, canvas: document.createElement('canvas'), ready: false, dead: false, eng: null, bad: false };
      (async () => {
        const g = beatQuestBoutGeos(x); await Promise.all([g.job, beatQuestBoutLoad([x.sp, x.name]), x.ally ? null : beatQuestFoesLoad(), x.ally ? null : beatQuestFoeHitLoad()]); if (l.dead) return; if (!g.A.ok || !g.B.ok || (!msxFxMoveOf(x.sp, x.name) && !msxFxRowOf(x.name))) { l.bad = true; return; } if (!x.ally && !x.mates.length && msxFxMoveOf(x.sp, `${x.name}・1体`)) x.name += '・1体'; if (!x.ally && W > H && msxFxMoveOf(x.sp, `${x.name}・横`)) x.name += '・横'; // 1体ずつ順に当てる技を、1体で受ける時の振り付け / 横画面だけの振り付け
        const mv = msxFxMoveOf(x.sp, x.name), row = mv || msxFxRowFor(x.name, 'power', 1), rig = row.run ? await beatQuestRunPics(x.me, row.poses, beatQuestBoutArm(x, x.me, true, row)) : row.prep ? await row.prep(x.me) : true /* prep … その技のために焼く体の部品など(振り付けのファイルに書く) */, side = x.ally ? 'A' : 'B', P = beatQuestBoutPlace(W, H, g, !!(row.far || row.beam), x.foe.kind === 'boss'); if (l.dead) return; if (!rig) { l.bad = true; return; } // 走る体が焼けない時は、今までの場面で出す
        if (MSX_FX_GUARD.bq) MSX_FX_GUARD.bq.own = !!row.ink; if (P.all && row.mate) for (const z of P.all) z.at = beatQuestBoutRealMs(row, row.mate[Number(z.id.slice(1)) - 1] || 0, beatQuestBoutAfter(x, row, null) + 60, !!x.guard); BEAT_QUEST_BOUT_MATES.list = (P.all || []).slice().sort((a, b) => (a.id < b.id ? -1 : 1)).map((z) => [z.x, P.G + z.y, z.h]); BEAT_QUEST_BOUT_MATES.base = [P.A, P.G, P.hA];
        const who9 = BEAT_QUEST_WEAR_IN.of ? [x.me, ...x.mates].map((m) => (BEAT_QUEST_WEAR_IN.of(m) || {}).key || '') : [], fitKey = `${x.sp}/${x.name}|${W}x${H}|${who9.join('|')}|${beatQuestBoutForm(x, row) /* 武器の技は、武器の大きさで足り方が変わる */}`; const need9 = BEAT_QUEST_WEAR_IN.size ? [x.me, ...x.mates].reduce((n, m) => n + BEAT_QUEST_WEAR_IN.size(BEAT_QUEST_WEAR_IN.of(m)), 0) : 0, room9 = BEAT_QUEST_BOUT_ROOM[x.name.replace(/^bq:([A-Za-z]+・)?|・(横|1体)$/g, '')], t9 = performance.now(); let fit = BEAT_QUEST_BOUT_FIT.get(fitKey) || (room9 && need9 ? Math.max(0.4, Math.min(1, Math.floor(Math.sqrt(room9 * 1e4 / need9) * 20) / 20)) : 1); // 装備の絵の細かさ(下の BEAT_QUEST_BOUT_FIT)
        const art = x.ally ? null : (beatQuestFoeStageOf(x.foe) || {}).art, o = msxFxStageOpt() || { light: true, shake: 0 }, div = document.createElement('div'), team = (...m) => ({ members: m }), pal = (m, i) => ({ species: m.sp, colors: m.colors, plain: !x.ally || i !== undefined || (x.name.startsWith('bq:') && !row.limb) /* 振り付けが自分で体を描く技は、舞台の手足を使わない */, arm: beatQuestBoutArm(x, m, i === undefined, row), limbs: i === undefined && beatQuestBoutKid(x) ? beatQuestBoutLimb(m.sp) : null, form: i === undefined && beatQuestBoutKid(x) && BEAT_QUEST_FORM.has(m.sp) ? BEAT_QUEST_FORM.step(m.sp, x.tech) : 0, wear: BEAT_QUEST_WEAR_IN.of ? BEAT_QUEST_WEAR_IN.of(m) : null /* 装備の見た目(39-beat-quest-wear.jsx。配信に入れるまでは null) */, wearZ: fit }) /* plain = 腕の切り出しを作らない。技を出さない子には要らず、作ると絵の面(2048角)がいっぱいになって、技の絵が置けなくなる */, armed9 = !!beatQuestBoutArm(x, x.me, true, row), lag9 = (!armed9 && row.lagBare) || beatQuestBoutLag(x, row) /* 武器の表示が切の時は、素の技の長さに合わせる */, layer0 = x.help && row.help ? row.help(x, { short: beatQuestFxLen() === 'short' }) /* 味方を助ける技は、届く光まで振り付けの側が描く */ : x.aura ? beatQuestAuraOf(x.aura.ids, beatQuestFxLen() === 'short' || !!row.brief, x.risen, row.hue, lag9, row.trail && !armed9 ? row.trail : null, x.ally ? beatQuestOmenOf(x.me.sp) : null) : null, move = [[{ name: x.name, kind: 'power' }]]; const arm0 = beatQuestBoutKid(x) ? beatQuestBoutArm(x, x.me, true, row) : null, layer = beatQuestBoutKid(x) ? await beatQuestBurstLayer(x, arm0, await beatQuestStrikeOf(x, arm0, layer0), row) : layer0; if (l.dead) return; if (layer && typeof Audio_ === 'object' && Audio_) layer.se.forEach(([, f]) => Audio_.preloadSE(f)); if (layer && layer.tex.some((k) => /^aqSh/.test(k))) { await BEAT_QUEST_AURA_SHIELD.load(); if (l.dead) return; } /* 盾の絵 */ // 武器の技の効果の音は、出ると決まったこの場面の分だけ、組み立てる間に読む
        if (beatQuestBoutKid(x)) { P.near = true; P.wa = beatQuestArmHand(x.techId); P.room = beatQuestBoutRoom(MSX_FX_FAMILY[x.sp], x.name); await beatQuestBoutDome(row, beatQuestBoutBg(b)); if (l.dead) return; } else BEAT_QUEST_BOUT_DOME.im = null;
        const make = () => l.eng = msxFxEngine(l.canvas, div, div, { ...o, w: W, h: H, place: P, guard: x.guard == null ? null : { k: 'bq', lv: x.guard }, reel: x.brace ? beatQuestBraceReel : null, num: false, venue: '', layer, gone: (k) => l.gone === k, tip: x.ally ? null : (id, p, q, h) => { const f = l.fall; if (!f) return p; const v = id === 'A0' ? beatQuestFallRest(p, q - f.at) : p, no = f.ids.indexOf(id); return no < 0 ? v : beatQuestFallPose(v, q - f.at, h, f.plan, no); }, frames: [{ d: 1 }], teams: { A: team(pal(x.me), ...x.mates.map((m, i) => pal(m, i))), B: team({ species: x.ally ? x.foe.sp : x.sp, src: x.foeSrc, glow: art && art.glow, cuts: x.ally ? null : row.cut, limbs: x.ally ? null : row.limbs, plain: x.plain || x.ally }) }, log: [{ [side === 'A' ? 'aMoves' : 'bMoves']: move }],
          field: async () => { const im = await msxFxLoadImg(beatQuestBoutBg(b)); if (!im) return null; const w = Math.round(W * 1.16), h = Math.round(H * 1.08), R = beatQuestBoutBgRect(beatQuestBoutBg(b), W, H, im.naturalWidth, im.naturalHeight), top = -(R.y + (h - H) / 2), up = (row.pull || (P.near && (!msxFxTexNeeds(row).includes('skyDome') || (P.room && P.room.sky)))) && W > H ? Math.floor(Math.min(top, H * 0.6)) : 0, q = Math.min(1.5, 1100 / Math.max(w, h)) * Math.sqrt(h / (h + up)) * (fit <= 0.45 && beatQuestBoutKid(x) ? 0.75 : 1) /* 28体の技で、装備の絵を下限まで粗くしても置き場が足りない時だけ */; /* 引く技は、空の続きも焼く。面を増やさないよう、その分だけ細かさを下げる */ const cv = msxFxCanvas(Math.round(w * q), Math.round((h + up) * q), (c) => { c.imageSmoothingQuality = 'high'; c.scale(q, q); c.drawImage(im, R.x + (w - W) / 2, up - top, R.w, R.h); }); cv.up = up; return cv; } });
        const area = BEAT_QUEST_WEAR_IN.area || {}, kid9 = BEAT_QUEST_HOLD_KID.area; area.n = kid9.n = 0; let ok = await make().load(), lost, t8 = t9; if (l.dead) return;
        while (ok && fit > 0.4 && (area.n || kid9.n) && l.eng.missed() && (lost = beatQuestBoutLack(l.eng, row, layer)).length) { fit = area.n ? beatQuestBoutFitNext(fit, lost, area.n) : fit > 0.7 ? 0.7 : 0.4 /* 装備の絵が無い時: 動かす体に持たせる武器と、立ち絵の部品を粗くする(39-beat-quest-wield-hold.jsx) */; area.n = kid9.n = 0; BEAT_QUEST_BOUT_FIT.set(fitKey, fit); const now = performance.now(); if (now - t9 + (now - t8) > BEAT_QUEST_BOUT_WAIT - 400) break; /* 組み直すと待つ上限に間に合わない時は、このまま出す(次からは、覚えた細かさで組む) */ t8 = now; l.eng.free(); l.canvas = document.createElement('canvas'); ok = await make().load(); if (l.dead) return; }
        Object.assign(l, { ready: ok, bad: !ok, x, row, side, P, layer, lag: lag9 });
      })().catch(() => { l.bad = true; });
    },
    // 絵の面に置けなかった技の絵の名前(空なら全部そろっている)。撮る道具と検査が見る
    get lack() { return L && L.ready ? beatQuestBoutLack(L.eng, L.row, L.layer) : null; },
    state: (b) => (L && L.key === keyOf(b) ? (L.ready ? 'ready' : L.bad ? 'bad' : 'wait') : 'none'),
    // 1手を動かす。使えない時は null
    start({ root, rate, ko, crit, vanish = null, fall = null }) {
      const l = L, host = root.querySelector('.bqx-host'); if (!l || !l.ready || !host || !l.eng.ok()) return null;
      const { x, row, side, eng, layer } = l, tier = x.ally ? beatQuestFxTier(rate, x.big, ko) : x.guard ? 1 : 2, brief = beatQuestFxLen() === 'short', K = Math.min(brief ? (x.ally ? BEAT_QUEST_AURA_SHORT.wind : 380) : layer && !row.bqLong ? BEAT_QUEST_AURA_WIND : row.bqLead || 1000 /* bqLong = 「防御ダウン」などが付いても、溜めを縮めない技(熟練のランク5)。bqLead = 溜めを長くしてよい技だけ(掌打の、正面の場面)。wind は、風を描く関数の名前としてサクセスの振り付けが使っている */, row.k ? -msxFxKeys(row.k)[0].t : 760), hit = BEAT_QUEST_BOUT_LEAD + K, after = Math.max(beatQuestBoutAfter(x, row, layer && layer.bare ? null : layer) /* bare … 効果は無く、武器の一撃だけを重ねる技。場面の長さは変えない */, x.brace ? BEAT_QUEST_BRACE_REEL[brief ? 'short' : 'end'] : 0), VA = vanish ? vanish.start + (vanish.late ? Math.max(0, after + 60 - vanish.start) : 0) : 0 /* 消え始め(当たりから) */, act = hit + (ko ? Math.max(brief ? 1500 : 2000, after) : after + 60), end = Math.max(act + (fall ? fall.len : 0), vanish ? hit + VA + vanish.end - vanish.start : 0), t0 = performance.now();
      l.fall = fall ? { ids: x.seats.map((i, k) => (fall.who.includes(i) ? `A${k}` : '')).filter(Boolean).sort((a, b) => (a === 'A0') - (b === 'A0')) /* 消える順。奥の子から、手前の子は最後 */, at: act - hit - 30, plan: fall } : null;
      const tally = x.ally && ko ? null /* 味方のとどめは、1発で決める振り付けになる */ : beatQuestBoutTally(row, act - hit, !!x.guard), when = (m) => beatQuestBoutRealMs(row, m, act - hit, !!x.guard), e = { ev: 'tech', side, name: x.name, kind: 'power', hit: true, dmg: 0, guarded: !!x.guard, crit: x.ally && !!crit };
      eng.row({ log: [e], frames: [{ d: 1, hp: { A: [1], B: [1] }, g: { A: 40, B: 40 } }], pos: 0, e, fx: { cut: BEAT_QUEST_BOUT_LEAD - 20, rank: [1, 2, 3, 4][tier], big: false, fin: !!ko, stop: [40, 60, 90, 110][tier] }, hitMs: hit, total: act, tier: [1, 2, 3, 3][tier], ended: false, win: null, at: t0 });
      host.appendChild(l.canvas); root.classList.add('bqx', 'bqbout'); if (vanish) root.classList.add('bqv-out'); eng.draw(t0); const q = eng.times(); if (!q) { root.classList.remove('bqbout'); free(); return null; }
      let id = 0; const step = (t) => { id = 0; if (l.dead) return; try { if (eng.ok()) eng.draw(t); } catch (err) { return; } id = requestAnimationFrame(step); }; id = requestAnimationFrame(step);
      const lent = x.name.startsWith('bq:') && !row.se ? ((MSX_FX_MOVES.bqfoe || {}).seOf || {})[x.name] : '', [lentF, lentN] = lent ? lent.split('/') : [], q0 = ko ? beatQuestKoTimes(q, row) : q, snd = beatQuestBoutSe(lent ? { ...q0, name: lentN, fam: lentF } : q0, tier, { ko, guard: x.ally ? null : x.guard, own: beatQuestBoutOwnSe(x, row), crit: e.crit, key: `${x.sp}/${lentN || x.name}`, row: x.help ? null : beatQuestHitSeRow([x.sp, lentN || x.name], x.mv || x.tech, beatQuestBoutForm(x, row) || undefined) }), own = [], list = x.brace ? [...snd.list, ...BEAT_QUEST_BRACE_REEL.se.map(([t, f, db]) => [hit + t, f, db])] : layer ? [...snd.list, ...layer.se.filter(([t, , , whole]) => !whole || hit + t >= 0).map(([t, f, db]) => [Math.max(0, hit + t), f, db])] : snd.list, move = (n, f, o) => { if (n) { const a = n.animate(f, { fill: 'both', ...o }); a.bqOwn = true; own.push(a); } }, anims = root.getAnimations({ subtree: true });
      if (vanish) move(root.querySelector(x.ally ? '.hit-readout' : '.party .num'), [{ opacity: 1 }, { opacity: 0 }], { duration: 220, delay: hit + VA + vanish.len * 0.12, easing: 'ease-in' }); // 消える間は、数字を下げて絵を見せる
      if (ko || vanish) move(root.querySelector('.ko-stamp'), vanish ? [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.12) rotate(-8deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(.3) rotate(-8deg)', offset: 0.12 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.06) rotate(-8deg)', offset: 0.72, easing: 'ease-out' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(-8deg)' }] /* 光の玉がはじけた所から出る */ : [{ opacity: 0, transform: 'translate(-50%,-50%) scale(3.2) rotate(-14deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(.9) rotate(-6deg)', offset: 0.42, easing: 'ease-out' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.12) rotate(-8deg)', offset: 0.68 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(-8deg)' }], vanish ? { duration: Math.max(160, vanish.len * (1 - BEAT_QUEST_VANISH_POP) * 0.8), delay: hit + VA + vanish.len * BEAT_QUEST_VANISH_POP, easing: 'ease-out' } : { duration: 380, delay: hit + 1080, easing: 'cubic-bezier(.5,0,.8,.6)' });
      if (x.brace) { // 大技を受け止めた: 弾けた光 → 「受け止めた！」→ のけぞったボスに「被ダメージ +30%」
        const z = eng.seatAt(200), W = root.offsetWidth, H = root.offsetHeight, R9 = BEAT_QUEST_BRACE_REEL, mark = root.querySelector('.brace-mark'), burst = root.querySelector('.brace-burst');
        if (z) { const foe = (eng.seatAt(1400) || z).me, mid = (z.me.x + z.to.x) / 2; root.style.setProperty('--bx', `${Math.round(mid)}px`); root.style.setProperty('--by', `${Math.round(z.to.y - z.to.h * 0.5)}px`); if (mark) { const w = mark.offsetWidth / 2 + 6, h = mark.offsetHeight / 2 + 4; root.style.setProperty('--mx', `${Math.round(Math.max(w, Math.min(W - w, foe.x)))}px`); root.style.setProperty('--my', `${Math.round(Math.max(h, Math.min(H - h, foe.y - foe.h * 0.16)))}px`); } }
        move(burst, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.35) rotate(-20deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', offset: 0.28, easing: 'ease-out' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.35) rotate(14deg)' }], { duration: 420, delay: hit + R9.at - 60 });
        move(root.querySelector('.brace-stamp'), BEAT_QUEST_BRACE_STAMP, { duration: 420, delay: hit + R9.at }); move(mark, BEAT_QUEST_BRACE_STAMP, { duration: 380, delay: hit + R9.mark });
      }
      move(root, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, delay: end - 170, easing: 'ease-in' });
      // ライフの帯: 順に当てる技は当たった子から、連打の技は1打ごとに減らす(見せ方だけ。減る量と計算は変えない)
      const bar = (box, L) => { if (!box) return; const last = L[L.length - 1][0] + 1, w = (v) => (v >= 1 ? 'var(--a)' : `calc(var(--b) + (var(--a) - var(--b)) * ${v})`);
        move(box.querySelector('.cur'), [{ width: 'var(--b)', offset: 0 }, ...L.flatMap(([t, v], i) => [{ width: i ? w(L[i - 1][1]) : 'var(--b)', offset: t / last }, { width: w(v), offset: Math.min(1, (t + 1) / last) }])], { duration: last, delay: hit });
        move(box.querySelector('.ghost'), [{ width: 'var(--b)' }, { width: 'var(--a)' }], { duration: 300, delay: hit + last + 160, easing: 'ease-out' }); };
      if (tally && x.ally) bar(root.querySelector('.ui .foe>.hp'), tally.steps);
      const life = {}; if (!x.ally) x.seats.forEach((seat, k) => { if (x.seats.length > 1) life[seat] = [[k ? when((row.mate || [])[k - 1] || 0) : 0, 1]]; else if (tally) life[seat] = tally.steps; }); if (x.help && row.reach) x.crew.forEach((i, k) => { life[i] = [[Math.round(when(row.reach[k] || 0)), 1]]; }); /* 助ける技: 光が届く時刻に、ライフと回復の数字を動かす */ // 味方のライフの札(39-beat-quest-life-plate.jsx)が、この時刻に減らす
      // とどめの「撃破!」の字: 倒した子の顔と、倒れた子の顔・帯・数字(縦)をよけて、元の場所からいちばん近い空きへ。返す値 = 字の四角
      const stampAt = (num, text) => {
        const st = (ko || vanish) && root.querySelector('.ko-stamp'); if (!st || !st.offsetWidth) return []; const W = root.offsetWidth, H = root.offsetHeight, w = st.offsetWidth, h = st.offsetHeight + w * 0.10 /* 斜めの分 */, sx0 = st.offsetLeft, sy0 = st.offsetTop, zv = vanish && eng.seatAt(VA), foeAt = zv && (x.ally ? zv.to : zv.me), hero = zv && (x.ally ? zv.me : zv.to), a9 = foeAt ? foeAt.r + foeAt.spin : 0, x0 = foeAt ? foeAt.x + Math.sin(a9) * foeAt.h / 2 : sx0, y0 = foeAt ? foeAt.y - Math.cos(a9) * foeAt.h / 2 - H * (W > H ? 0.14 : 0.03) : sy0 /* 消える時は、敵の居た所の少し上がいちばんよい */, O = beatQuestCoachRectOf(root), me = beatQuestBoutFaceOf(x.ally ? x.me : x.foe), to = beatQuestBoutFaceOf(x.ally ? x.foe : x.me), F = [];
        if (!vanish) for (let q = 1120; q <= 1840; q += 120) { const z = eng.seatAt(q); if (z) F.push([beatQuestBoutFace(z.me, me), 1.2], [beatQuestBoutFace(z.to, to), 0.8]); }
        const keep0 = num && num.textContent; if (num) num.textContent = text; /* 出ている時の字の幅で測る */ const box = [...root.querySelectorAll('.band,.ui .foe>.hp,[data-beat-quest-life]'), ...(W > H || !num || vanish ? [] : [num])].map((el) => { const c = beatQuestCoachRectOf(el); return [c.left - O.left - 4, c.top - O.top - 4, c.left - O.left + c.width + 4, c.top - O.top + c.height + 4]; }).filter((c) => c[2] > c[0] + 8); if (hero) box.push([hero.x - hero.w * 0.56, hero.y - hero.h * 1.04, hero.x + hero.w * 0.56, hero.y]); /* 味方の体と、手の武器 */ let best = [x0, y0], low = 1e9; if (num) num.textContent = keep0;
        for (let i = 0; i <= 24; i++) for (let j = 0; j <= 40; j++) { const e9 = vanish ? 16 : 4, X = w / 2 + e9 + (W - w - e9 * 2) * i / 24, Y = h / 2 + 4 + (H - h - 8) * j / 40; let c = Math.hypot(X - x0, Y - y0) / H; for (const [[a, b, r9], k] of F) c += k * msxCl((w / 2 + r9 - Math.abs(X - a)) / r9 / 0.6) * msxCl((h / 2 + r9 - Math.abs(Y - b)) / r9 / 0.6); for (const [l, t, r, b] of box) { const ox = Math.min(X + w / 2, r) - Math.max(X - w / 2, l), oy = Math.min(Y + h / 2, b) - Math.max(Y - h / 2, t); if (ox > 0 && oy > 0) c += 2 + 6 * oy / h; } if (c < low) { low = c; best = [X, Y]; } }
        l.burst = [best[0] - w / 2, best[1] - h / 2, best[0] + w / 2, best[1] + h / 2]; const at = { translate: `${Math.round(best[0] - sx0)}px ${Math.round(best[1] - sy0)}px` }; move(st, [at, at], { duration: 1 }); return [[best[0] - w / 2, best[1] - h / 2, best[0] + w / 2, best[1] + h / 2]];
      };
      const seat = (num, text, stamp) => { // 横だけ: 数字の箱を、受けた子の近くへ置く。返す値 = はじける向き(左 -1・右 1)
        const box = x.ally ? root.querySelector('.hit-readout') : num, seats = []; if (!box || !num) return 0; for (let q = 0; q <= (ko ? Math.max(1440, row.bqSeat || 0) : row.bqSeat || 880) /* とどめは、飛ばされて倒れるまで見る。後から元の場所へ戻って来る技(bqSeat)は、戻りも避ける */; q += 80) { const z = eng.seatAt(q); if (z) seats.push(z); } if (seats.length < 6) return 0;
        const keep0 = num.textContent; num.textContent = text; root.style.setProperty('--bq-num-x', '0px'); root.style.setProperty('--bq-num-y', '0px');
        const O = beatQuestCoachRectOf(root), at = (el) => { const r = beatQuestCoachRectOf(el); return [r.left - O.left, r.top - O.top, r.left - O.left + r.width, r.top - O.top + r.height]; }, b = at(box), w = box.offsetWidth, h = box.offsetHeight, W = root.offsetWidth, H = root.offsetHeight, out = x.ally ? 1 : -1;
        const keep = [...root.querySelectorAll('.band,.ui .foe>.hp,[data-beat-quest-life]')].map(at).filter((r) => r[2] > r[0]).map((r) => [r[0] - 4, r[1] - 4, r[2] + 4, r[3] + (root.querySelector('.critlbl') ? 13 : 4)]); /* 会心の字は斜めなので、帯との間を広く */ 
        // とどめ(横): 飛ぶ間と、倒れた後とで空いている所がちがう。飛ぶ間の顔をよけて置き、地面に落ちた瞬間に、倒れた顔と「撃破!」をよけた所へ跳ね上がる
        const o9 = { W, H, w: w * 1.08, h: h * 1.08, ko: !!ko, me: beatQuestBoutFaceOf(x.ally ? x.me : x.foe), to: beatQuestBoutFaceOf(x.ally ? x.foe : x.me), out, at: beatQuestBoutNumAt(x, row) || (!x.ally && x.mates.length ? 'all' : 'side') }, fly = ko ? seats.slice(0, 13) : seats, p = beatQuestBoutNumSpot({ ...o9, seats: fly, keep: ko ? keep : [...keep, ...stamp] }), p2 = ko && seats.length > 16 ? beatQuestBoutNumSpot({ ...o9, seats: seats.slice(14), keep: [...keep, ...stamp], near: p }) : !ko && row.bqNumTo ? beatQuestBoutNumSpot({ ...o9, seats, keep, at: row.bqNumTo }) /* 倒れて来る子の顔が、はじめの場所に重なる技: 敵が上に居る間に、この場所へ寄せる [横, 縦, 時刻] */ : p; num.textContent = keep0; if (p2 !== p && Math.hypot(p2[0] - p[0], p2[1] - p[1]) > 12) { const g = p2.map((v, i) => v - p[i]), f = (u, y) => ({ translate: `${(g[0] * u).toFixed(1)}px ${(g[1] * u + y).toFixed(1)}px` }); move(box, [f(0, 0), { ...f(0.7, -H * 0.05), offset: 0.55, easing: 'ease-in' }, f(1, 0)], { duration: 240, delay: hit + (ko ? MSX_FX_KO_LAND : row.bqNumTo[2]) - 90, easing: 'ease-out', composite: 'add' }); }
        root.style.setProperty('--bq-num-x', `${Math.round(p[0] - w / 2 - b[0])}px`); root.style.setProperty('--bq-num-y', `${Math.round(p[1] - h / 2 - b[1])}px`); return out;
      };
      const low = (num, text) => { // 縦だけ: 味方の技で、数字の場所を決め直したい技(numV)。会心の字も一緒に動くよう、箱ごとずらす。はじける向きは無し(0)
        const NV = x.ally && beatQuestBoutNumV(x, row), box = root.querySelector('.hit-readout'); if (!box) return 0; box.style.translate = ''; if (!NV || !num) return 0;
        const keep0 = num.textContent; num.textContent = text; const O = beatQuestCoachRectOf(root), r = beatQuestCoachRectOf(num); num.textContent = keep0; box.style.translate = `${Math.round(O.left + O.width * NV[0] - r.left - r.width / 2)}px ${Math.round(O.top + O.height * NV[1] - r.top - r.height / 2)}px`; return 0;
      };
      const pop = (num, text) => { let ggAt = null; const gg = root.querySelector('.great-guard'), lbl = root.querySelector('.critlbl'), wide = root.offsetWidth > root.offsetHeight, go0 = wide ? 0 : low(num, text) /* 「撃破!」が数字をよけるので、縦の数字は先に動かす */, stamp = stampAt(num, text), go = wide ? seat(num, text, stamp) : go0, NV = wide ? null : beatQuestBoutNumV(x, row), V = !x.ally && NV && num && num.offsetParent ? [beatQuestCoachRectOf(num.offsetParent), beatQuestCoachRectOf(root)] : null, /* 縦の数字の場所を決め直したい技だけ: numV = [まん中の横, 縦](画面を1とした割合) */ top = beatQuestPopFit(root, num, 2.1, text, gg ? () => { ggAt = beatQuestGreatGuardRead(root, gg, num); } : null) /* 画面からはみ出さない上限 */, z = Math.min(top, x.ally ? (wide ? [1.2, 1.25, 1.3, 1.35] : [1.5, 1.7, 1.9, 2.1])[tier] : wide ? 1.18 : 1.35), z2 = beatQuestPopFit(root, lbl, wide ? 1.3 : 1.8); /* 横は背が低いので、ふくらみを小さく(技の名前の札と攻め手にかからない) */ const sl = (k) => (go ? { translate: `${-go * k * (x.ally ? 26 : 14)}px ${k * 8}px` } : {}); if (V) { const at = { left: `${V[1].left + V[1].width * NV[0] - V[0].left - num.offsetWidth / 2}px`, top: `${V[1].top + V[1].height * NV[1] - V[0].top - num.offsetHeight / 2}px`, right: 'auto', bottom: 'auto' }; move(num, [at, at], { duration: 1 }); } move(num, [{ opacity: 0, scale: String(z), ...sl(1) }, { opacity: 1, scale: String(z), offset: 0.01, ...sl(1) }, { opacity: 1, scale: '.86', offset: 0.4, easing: 'ease-out', ...sl(-0.3) }, { opacity: 1, scale: String(Math.min(1.1, z)), offset: 0.65, ...sl(-0.1) }, { opacity: 1, scale: '1', ...sl(0) }], { duration: 300, delay: hit, easing: 'cubic-bezier(.5,0,.7,.4)' }); if (tally) move(num, [{ scale: '1' }, { scale: String(x.ally ? Math.min(top, wide ? 1.6 : 1.9) /* 決めの一撃で、大きくはね上がる */ : Math.min(1.45, z)), offset: 0.18 }, { scale: '.92', offset: 0.55 }, { scale: '1' }], { duration: x.ally ? 380 : 280, delay: hit + tally.last, fill: 'none', easing: 'ease-out' }); move(lbl, [{ opacity: 0, scale: String(z2) }, { opacity: 1, scale: '.92', offset: 0.5 }, { opacity: 1, scale: '1' }], { duration: 300, delay: hit + 110, easing: 'ease-out' });
        if (ggAt) { const seats = [], F = (m) => (z) => beatQuestBoutFace(z, beatQuestBoutFaceOf(m)); for (let q = 80; q <= 1360; q += 160) { const z = eng.seatAt(q); if (z) seats.push(z); } /* よく防げた時の字(39-beat-quest-great-guard.jsx) */
          if (beatQuestGreatGuardPut({ el: gg, read: ggAt, numAt: V ? NV : null, seats, mates: x.mates.length ? BEAT_QUEST_BOUT_MATES.list : [], base: BEAT_QUEST_BOUT_MATES.base, faceMe: F(x.foe), faceTo: F(x.me) })) move(gg, BEAT_QUEST_GREAT_GUARD_POP(wide ? 1.3 : 1.6), { duration: 300, delay: hit + 110, easing: 'ease-out' }); } };
      if (layer && layer.team && l.lag && root.offsetWidth > root.offsetHeight) move(root.querySelector('.hit-readout'), [{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: hit + l.lag - 120, easing: 'ease-in' }); // 横: 武器の効果で味方へ寄る時は、数字を先に消す(戻ってきた敵の顔にかかるため)
      // 案内で説明する間の置き直し(r1226-344)。止まったまま読むので、数字と会心の字を、味方と敵の体・技の札・ライフに重ねず、敵の側へ出す(敵が消えた後は、敵の居た所)。体の場所は、吹き出しが避けるための目印(data-bq-body)にする
      const teach = () => {
        const box = x.ally && root.querySelector('.hit-readout'), q0 = end - hit - 240; /* 場面の側が止める合図を出す時刻。本当に止まった時刻は使わない(遅い端末ほど合図が遅れ、動いている途中のコマで止まって、体が画面から切れた) */ let z = box && !l.dead ? eng.seatAt(q0) : null; if (!z) return; const O = beatQuestCoachRectOf(root), W = root.offsetWidth, H = root.offsetHeight, at = (el) => { const r = beatQuestCoachRectOf(el); return [r.left - O.left, r.top - O.top, r.left - O.left + r.width, r.top - O.top + r.height]; }, body = (y) => [y.me, ...(vanish ? [] : [y.to])].map((s) => [s.x - s.w * 0.54, s.y - s.h, s.x + s.w * 0.54, s.y]), cut = (y) => body(y).reduce((n, r) => n + Math.max(0, -r[0]) + Math.max(0, r[2] - W) + Math.max(0, r[3] - H), 0);
        let far = cut(z), qb = q0; const take = (q, y) => { far = cut(y); z = y; qb = q; };
        if (far > 4) { const later = []; for (let q = q0; q <= q0 + 1500; q += 60) { const y = eng.seatAt(q); if (y) later.push([q, y]); } const low = Math.min(...later.map(([, y]) => cut(y))); take(...later.find(([, y]) => cut(y) <= low + 0.25)); /* いちばん収まる所まで動き終えた、はじめのコマ */ for (let q = q0 - 60; far > 4 && q >= 160; q -= 60) { const y = eng.seatAt(q); if (y && cut(y) < far - 1) take(q, y); } /* 後のコマに無ければ、当たった後の前のコマも探す */ }
        eng.draw(t0 + hit + qb); if (l.dead) return; let B = body(z); // 飛ばされて画面の外へ出かけている時は、戻って来た所のコマにする
        const mark = () => B.forEach((r) => { const i = document.createElement('i'); i.setAttribute('data-bq-body', ''); i.style.cssText = `position:absolute;left:${r[0]}px;top:${r[1]}px;width:${r[2] - r[0]}px;height:${r[3] - r[1]}px;pointer-events:none`; host.appendChild(i); });
        const els = [...box.querySelectorAll('.num,.critlbl,.bqp-brk')].filter((e) => e.offsetWidth); if (!els.length) { mark(); return; } [box, ...els].forEach((e) => { if (typeof e.getAnimations === 'function') e.getAnimations().forEach((a) => a.cancel()); }); const o9 = els.map(at), u = [0, 1, 2, 3].map((i) => Math[i < 2 ? 'min' : 'max'](...o9.map((r) => r[i]))), w = u[2] - u[0], h = u[3] - u[1]; let cx = (u[0] + u[2]) / 2, cy = (u[1] + u[3]) / 2;
        const bar = [...[...root.querySelectorAll('.band,.ui .foe>.hp,.ui .bqp-foe-nm')].map(at), W > H ? [0, H - 62, beatQuestGuideSides()[0] + 132, H] : [W / 2 - 66, H - 62, W / 2 + 66, H] /* 下の「案内をやめる」。横は左下 */], [tx, ty] = vanish && l.burst ? [(l.burst[0] + l.burst[2]) / 2, (l.burst[1] + l.burst[3]) / 2] : [cx, cy], hit9 = (X, Y, r, w1, h1) => { const ox = Math.min(X + w1 / 2 + 6, r[2]) - Math.max(X - w1 / 2 - 6, r[0]), oy = Math.min(Y + h1 / 2 + 6, r[3]) - Math.max(Y - h1 / 2 - 6, r[1]); return ox > 0 && oy > 0 ? 0.6 + (ox * oy) / (w1 * h1) : 0; };
        // 空きが足りない時(体の広い子・小さい画面)だけ、字を1段ずつ縮めて収める
        const spot = (B) => { let best = [cx, cy, 1], low = 1e9; for (const k of box.offsetWidth ? [1, 0.9, 0.8, 0.7, 0.6] : [1]) { const w1 = w * k, h1 = h * k; if (low < 0.6) break; for (let i = 0; i <= 32; i++) for (let j = 0; j <= 32; j++) { const X = w1 / 2 + 12 + (W - w1 - 24) * i / 32, Y = h1 / 2 + 8 + (H - h1 - 16) * j / 32; let c = Math.hypot(X - tx, Y - ty) / Math.max(W, H) + (1 - k); for (const r of B) c += 4 * hit9(X, Y, r, w1, h1); for (const r of bar) c += 6 * hit9(X, Y, r, w1, h1); if (c < low) { low = c; best = [X, Y, k]; } } } return best; };
        // のけぞって戻る途中のコマには、縮めても空きが無い事がある。字が体に重なる時は、空きのある少し先のコマまで進めてから置く
        const ux = cx, uy = cy, clash = (B, [X, Y, k]) => o9.some((r) => { const a = X + ((r[0] + r[2]) / 2 - ux) * k, b = Y + ((r[1] + r[3]) / 2 - uy) * k, p = (r[2] - r[0]) / 2 * k, q = (r[3] - r[1]) / 2 * k; return B.some((m) => Math.min(a + p, m[2]) - Math.max(a - p, m[0]) > 2 && Math.min(b + q, m[3]) - Math.max(b - q, m[1]) > 2); });
        let best = spot(B); if (clash(B, best)) for (let q = qb + 40; q <= qb + 1200; q += 40) { const y = eng.seatAt(q); if (!y || cut(y) > Math.max(4, far + 0.25)) continue; const B2 = body(y), n = spot(B2); if (clash(B2, n)) continue; eng.draw(t0 + hit + q); if (l.dead) return; B = B2; best = n; break; }
        mark(); if (best[2] < 1) { box.style.scale = String(best[2]); const o1 = els.map(at); cx = (Math.min(...o1.map((r) => r[0])) + Math.max(...o1.map((r) => r[2]))) / 2; cy = (Math.min(...o1.map((r) => r[1])) + Math.max(...o1.map((r) => r[3]))) / 2; }
        const now = (/(-?[\d.]+)px(?: (-?[\d.]+)px)?/.exec(box.style.translate) || [0, 0, 0]).slice(1).map((v) => Number(v) || 0); box.style.translate = `${Math.round(now[0] + best[0] - cx)}px ${Math.round(now[1] + best[1] - cy)}px`;
      };
      return { pop, hit, end, tier, anims, tally, life, vanishAt: hit + VA, ...(fall ? { fallAt: act - 30, fallSeats: (q) => { const v = l.dead ? null : eng.seatAt(q); if (!v) return null; const c = v.cam, all = x.seats.map((i, k) => { const m = k ? BEAT_QUEST_BOUT_MATES.list[k - 1] : [l.P.A, l.P.G, l.P.hA]; return m ? { x: m[0] * c.z + c.tx, y: m[1] * c.z + c.ty, h: m[2] * c.z, down: fall.who.includes(i), no: l.fall.ids.indexOf(`A${k}`) } : null; }).filter(Boolean); return { down: all.filter((z) => z.down), up: all.filter((z) => !z.down), foe: v.me, face: beatQuestBoutFace(v.me, beatQuestBoutFaceOf(x.foe)) }; } } : {}), seatAt: (q) => { const z = l.dead ? null : eng.seatAt(q); return z && (x.ally ? z.to : z.me); }, hide: () => { l.gone = 'B'; }, burst: () => l.burst || null, se: { pre: [], hush: 0, list }, /* 今のコマで止める(案内で説明する間) */ freeze() { if (id) cancelAnimationFrame(id); id = 0; teach(); }, stop() { if (id) cancelAnimationFrame(id); snd.stop(); own.forEach((a) => { try { a.cancel(); } catch (err) {} }); free(); } };
    },
  };
})();
// 手に持つ武器(39-beat-quest-wield.jsx・印が切の間は null)。技を出す子は、武器の技ならその武器を振り、腕をのばす技なら反対の手に持ち替える
// 数字の置き場所。武器の技は、その武器の場所(row.bqNumArm の種類)があればそちら
const beatQuestBoutNumAt = (x, row) => { const a = x.ally && row.bqNumArm ? beatQuestBoutArm(x, x.me, true, row) : null; return (a && a.tech && row.bqNumArm[a.form]) || (!x.ally && BEAT_QUEST_FOE_NUM.has(`${x.foe.look || x.foe.sp}/${x.mv || x.tech}`) ? [0.85, 0.74] : row.bqNum); };
// 横: 受けた子の左へ駆け抜けて止まる敵の技。数字を左に置くと、止まった敵の顔に重なるので、右下に置く
const BEAT_QUEST_FOE_NUM = new Set(['コンビネーション', '体当たり', '広場のワンツー', '村一番突き刺し', '自慢のひっかき'].map((n) => `BqStory9/${n}`));
// 縦画面の数字の場所 [まん中の横, 縦](画面を1とした割合)。武器の技は体の動きがちがうので、その武器の場所(row.numVArm の種類)だけを使う
const beatQuestBoutNumV = (x, row) => { const a = x.ally && (row.numV || row.numVArm) ? beatQuestBoutArm(x, x.me, true, row) : null; return a && a.tech ? (row.numVArm || {})[a.form] : row.numV; };
// 効果を遅らせる長さ。武器の技は、その武器の数(row.lagArm の種類)があればそちら
const beatQuestBoutLag = (x, row) => { const a = x.ally && row.lagArm ? beatQuestBoutArm(x, x.me, true, row) : null; return (a && a.tech && row.lagArm[a.form]) || row.lag; };
// 振り付けの音。武器の技は、その武器の音の並び(row.seArm の種類、無ければ all)があればそちら
const beatQuestBoutOwnSe = (x, row) => { if (!x.name.startsWith('bq:')) return null; const f = row.seArm ? beatQuestBoutForm(x, row) : ''; return (f && (row.seArm[f] || row.seArm.all)) || row.se; };
// 武器の技で、いま手に持って当てる武器の種類(持たない・表示が切の時は '')
const beatQuestBoutForm = (x, row) => { const a = x.ally && x.name.startsWith('bq:') ? beatQuestBoutArm(x, x.me, true, row) : null; return (a && a.tech && a.form) || ''; };
const beatQuestBoutArm = (x, m, me, row) => { const id = me && x.ally ? String(x.techId || '') : '', a = typeof BEAT_QUEST_WIELD === 'object' ? BEAT_QUEST_WIELD.of(m, id) : null; return a ? { ...a, back: !!(me && x.ally && row && row.limb && !(beatQuestBoutKid(x) && BEAT_QUEST_FORM.own(a.sp))), ...(me && x.ally && x.name.startsWith('bq:') && (BEAT_QUEST_GRIP.has(a.sp) || BEAT_QUEST_HOLD_KID.has(a.sp)) ? { own: true, tech: beatQuestArmHand(id) } /* 39-beat-quest-wield-hold.jsx */ : { act: beatQuestArmHand(id) }) } : null; };
// 舞台を用意している間の絵: 背景と、始まる時と同じ場所・同じ大きさの2体。題の札も出しておく(背景だけの間を作らない)
const BeatQuestBoutStill = ({ b }) => {
  const [, tick] = React.useState(0), ref = React.useRef(null), [box, setBox] = React.useState(null), x = BEAT_QUEST_BOUT.of(b), g = x && beatQuestBoutGeos(x), ok = !!g && g.ok;
  React.useLayoutEffect(() => { const e = ref.current; if (e) { setBox([e.offsetWidth, e.offsetHeight]); BEAT_QUEST_BOUT.open(b, e.offsetWidth, e.offsetHeight); } }, []);
  React.useEffect(() => { if (ok || !g) return undefined; let on = true; g.job.then(() => on && tick((v) => v + 1)); return () => { on = false; }; }, [ok]);
  const row = x && (msxFxMoveOf(x.sp, x.name) || msxFxRowFor(x.name, 'power', 1)), P = ok && box ? beatQuestBoutPlace(box[0], box[1], g, !!(row.far || row.beam), x.foe.kind === 'boss') : null;
  const bgAt = (v) => { const im = v && (v.currentTarget || v); if (!im || !im.naturalWidth || !box) return; const R = beatQuestBoutBgRect(beatQuestBoutBg(b), box[0], box[1], im.naturalWidth, im.naturalHeight); Object.assign(im.style, { left: `${R.x}px`, top: `${R.y}px`, width: `${R.w}px`, height: `${R.h}px` }); }; // 舞台と同じ所に敷く
  const held = {}, armOf = (k) => { const m = k === 'B' ? null : k === 'A' ? x.me : x.mates[Number(k.slice(1)) - 1], a = m && beatQuestBoutArm(x, m, k === 'A', row), v = a && BEAT_QUEST_WIELD.still(a, (k === 'A' ? g.A : g.M[Number(k.slice(1)) - 1]).box, () => tick((n) => n + 1), (k === 'A' ? g.A : g.M[Number(k.slice(1)) - 1]).src); if (v && v.url) held[k] = v; return v && v.url ? <u className="arm"><img src={v.url} alt="" draggable={false} style={{ left: `${v.x * 100}%`, top: `${v.y * 100}%`, width: `${v.w * 100}%`, height: `${v.h * 100}%` }} /></u> : null; };
  const wornOf = (k, v) => { const m = !BEAT_QUEST_WEAR_IN.prep || k === 'B' ? null : k === 'A' ? x.me : x.mates[Number(k.slice(1)) - 1], w = m && BEAT_QUEST_WEAR_IN.prep(m, beatQuestBoutArm(x, m, k === 'A', row), v.box, () => tick((n) => n + 1), v.src); return w && w.url ? w : null; }; // 装備の見た目(体・武器ごと1枚。できるまでは、装備なしの絵)
  const one = (k, v = g[k], h = P[`h${k}`], x0 = P[k], y = 0, side = k) => { const w = h * v.w / v.h, [l, t, r, d] = v.box, iw = w / (r - l), ih = h / (d - t), full = wornOf(k, v), arm9 = full ? null : armOf(k); return <i key={k} className={`fig ${side}`} style={{ left: x0 - w / 2, top: P.G + y - h, width: w, height: h }}><s style={{ width: w * 0.8 }} />{full ? <u className="arm"><img src={full.url} alt="" draggable={false} style={{ left: `${full.x * 100}%`, top: `${full.y * 100}%`, width: `${full.w * 100}%`, height: `${full.h * 100}%` }} /></u> : <u><img src={(held[k] && held[k].body) || v.src} alt="" draggable={false} style={{ left: -l * iw, top: -t * ih, width: iw, height: ih }} /></u>}{arm9}</i>; };
  const pct = (v, max) => `${Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100))}%`, last = b.log[b.log.length - 1], nm = x && (x.ally ? x.me.name || beatQuestMonName(x.me.sp) : beatQuestFoeNameWrap(b.foe.name));
  return <div ref={ref} className={`mhqs mhqs-${last.k} bqp bqx bqbout-still`} aria-hidden="true"><img className="bg" src={beatQuestBoutBg(b)} alt="" ref={bgAt} onLoad={bgAt} />{P && P.all ? P.all.map((z) => one(z.id, g.M[Number(z.id.slice(1)) - 1], z.h, z.x, z.y, 'A')) : null}{P ? ['A', 'B'].map((k) => one(k)) : null}<div className="ui"><div className="band"><em>{nm}の<wbr />「{last.tech}」</em><small>{last.k === 'foe' ? beatQuestFoeRateText(last) : `成績 ${last.rate}%`}</small></div><div className="foe"><p className="bqp-foe-nm">{b.foe.name}</p><div className="hp"><i className="cur" style={{ width: pct(last.k === 'ally' ? Math.min(b.foe.hpMax, b.foe.hp + beatQuestSplitOf(b, last).fin) : b.foe.hp, b.foe.hpMax), animation: 'none' }} /></div></div>{last.k === 'foe' ? <div className="party">{b.members.map((m, i) => <div key={i} className="pm"><BeatQuestFace m={m} /><div className="hp"><i className="cur g" style={{ width: pct(last.aim === i || last.target === 'all' || beatQuestHurtOf(last, i) > 0 ? beatQuestHpBefore(last, m, i, beatQuestHurtOf(last, i)) : m.hp, m.hpMax), animation: 'none' }} /></div></div>)}</div> : null}</div></div>;
};

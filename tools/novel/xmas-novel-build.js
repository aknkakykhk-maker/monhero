#!/usr/bin/env node
// クリスマスのミステリーノベルの台本(SCRIPT.md の表)から、ゲームのデータ(monster-hero/src/parts/79-xmas-novel-script.jsx)を作る。
//   node tools/novel/xmas-novel-build.js            本番の台本(docs/progress/event-xmas-2026/SCRIPT.md)から作る。
//                                                     本文(C1- の場面)がまだ無いときは、仮の台本(docs/progress/xmas-novel/SAMPLE.md)から作る
//   node tools/novel/xmas-novel-build.js --sample   仮の台本から作る
//   node tools/novel/xmas-novel-build.js --check    作り直さずに、いまの生成物が台本と同じかだけ見る(違えば 1 で終わる)
//   node tools/novel/xmas-novel-build.js --from <md> 別の台本から作る
// 書き方は docs/progress/xmas-novel/FORMAT.md。気になる所(知らない話し手・答えの手がかりが台本に無い・行き先が無い)は「注意」に出す
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const REAL = path.join(ROOT, 'docs/progress/event-xmas-2026/SCRIPT.md');
const SAMPLE = path.join(ROOT, 'docs/progress/xmas-novel/SAMPLE.md');
const OUT = path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx');

// 話し手 → 人のid(79-xmas-novel-engine.jsx の XMAS_NOVEL_CAST)
const SPEAKERS = [
  ['あつ', 'atsu'], ['みゅあ', 'myua'], ['きき', 'kiki'], ['ももすけ', 'momosuke'], ['ドラ', 'dra'], ['きゅうこ', 'kyuko'],
  ['ソラシド', 'sorashido'], ['えるびん', 'erubin'], ['イチーカ', 'ichika'], ['もちまる', 'mochimaru'],
  ['黒羽', 'kuroba'], ['白瀬', 'shirase'], ['ワトソンくん', 'watson'],
  ['灰谷', 'haitani'],
  ['白衣の影', 'issa'], // おまけ「かぞえかぞえ装置」の白衣の博士(モンサクのイッサ博士を影で出す。名前は伏せる・r1126-115 追記26) // もしもの話「仮面のワルツ」の大人の客(絵なし・影の立ち絵。79-xmas-novel-engine.jsx の XMAS_NOVEL_SPEAKERS_EXTRA・r1126-115 追記7④)
];
// 過去編(12年前の聖夜)だけに出る、立ち絵の無い話し手(名前だけ出す。注意に出さない・r1126-046)
// 過去編の人で絵が届いた人(〔遺体:カノン〕で影にできる。立ち絵は画面が名札から引く: 79-xmas-novel-engine.jsx の XMAS_NOVEL_PAST_FIGURES・2026-11-29)
const PAST_BODIES = { カノン: 'kanon', 祖父: 'grandfather', 幼いももすけ: 'momosuke_child', ももすけの母: 'momosuke_mother' };
const PAST_SPEAKERS = ['カノン', '祖父', '幼いきゅうこ', '幼いイチーカ', '幼いももすけ', 'ももすけの母', '薬屋の主人', '幼いえるびん']; // 灰谷は人物の一覧へ移した(上の SPEAKERS・r1126-115 追記7④)
// 返しの行の英字(-dora など) → 人のid
const PERSON_KEYS = { dora: 'dra', dra: 'dra', mua: 'myua', myua: 'myua', miyua: 'myua', atsu: 'atsu', kiki: 'kiki', momo: 'momosuke', momosuke: 'momosuke',
  kyuko: 'kyuko', sorashido: 'sorashido', sora: 'sorashido', erubin: 'erubin', elvin: 'erubin', ichika: 'ichika', ichiika: 'ichika',
  mochimaru: 'mochimaru', mochi: 'mochimaru', kuroba: 'kuroba', shirase: 'shirase' };
const EXPRESSIONS = ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited'];
// 眠った顔はドラだけ(絵が santa/dra_sleep.PNG にしかない・r1126-077)
const SLEEP_FACE_WHO = ['dra'];
// ワトソンくんの表情差分(絵は images/story-guests/watson_*.png・r1126-115 追記11①)。ワトソンくんだけが使える
const WATSON_FACES = ['normal', 'recording', 'alert', 'thinking', 'idea', 'glitch'];
// 曲の印(SCRIPT.md §5)→ 曲のid。★ は推理の山場の新曲
const BGM_MARKS = {
  日: 'kaze_ga_soyogu', 不: 'melo_dullahan_clockwork', 怖: 'melo_dullahan_steel_ghost', 推: 'melo_dullahan_clockwork_alt',
  決: 'melo_kiss_mystery', 切: 'melo_sad_song_short', 温: 'close_to_your_heart_alt', 戦: 'senjou_no_shippuu', 屋: 'makutsu_no_senritsu',
  ボ: 'original_boss', なし: 'silence', 止: 'silence',
};
// 帯の頭の印 → 演出
const FX_TAGS = { 赤いにじみ: 'bleed', 倒れた影: 'fallen', 赤く光る: 'red', 幕が下りる: 'curtainDown', 幕がおりる: 'curtainDown', 幕が上がる: 'curtainUp', 幕があがる: 'curtainUp', 暗転: 'dark', 白転: 'white', 明転: 'light', ゆれ: 'shake', 揺れ: 'shake', 赤: 'red', 赤い一瞬: 'red', 題字: 'title', 章: 'chapter', 効果音: 'se', 悲鳴: 'se', 帯: 'band', 雪: 'snow', 手紙: 'letter' };
// 音の印(〔音:鐘〕など・r1126-066)→ 画面の xmasNovelSe の種類
const SOUND_MARKS = { 鐘: 'bell', 時計: 'tick', 柱時計: 'tick', 手紙: 'letter' };
// 素材庫の音(r1126-115 追記7③・docs/progress/SE_LIBRARY.md)。L. = その場で合成(79-xmas-novel-se.jsx の MH_SE_SYNTH)/ F. = ファイル(monster-hero/audio/se-xmas-<名前>.mp3)
//   〔音:ノック×3〕のように回数を書ける(ノック・足音・心臓・息は回数、時を打つは打つ回数(3まで)、不吉な鐘は 3 で三打)
Object.assign(SOUND_MARKS, {
  ノック: 'L.knock', 木の足音: 'L.stepWood', 雪の足音: 'L.stepSnow', 心臓: 'L.heartbeat', 息: 'L.breath', うなり: 'L.drone', 振り子: 'L.pendulum',
  風: 'L.wind', 鍵束: 'L.keys', 鍵を回す: 'L.lockTurn', タイプ: 'L.typewriter', 判子: 'L.stamp', めくる: 'L.pageTurn', 決定: 'L.decide',
  取り消し: 'L.cancel', 解放: 'L.unlock', 恋: 'L.loveSoft', 合成の鐘: 'L.bellToll', きしみ: 'L.doorCreak', 重い柱時計: 'L.clockHeavy',
  重い衝撃: 'L.thudHeavy', 閉まる扉: 'L.slamHeavy', 窓を叩く: 'L.knockGlass', 柱時計の鐘: 'L.clockChime', ねじを巻く: 'L.clockWind', // r1126-115 追記13・r1129
  不吉な鐘: 'F.bell-toll-omen', 時を打つ: 'F.clock-strike', 遠い叫び: 'F.scream-distant', 霊の声: 'F.wail-ghost', 笑いの残響: 'F.laugh-echo',
  逆さの笑い: 'F.laugh-reverse-swell', 迫る気配: 'F.swell-reverse', ガラスが割れる: 'F.glass-shatter', 倒れる: 'F.fall-heavy', 遠い扉: 'F.door-slam-far',
  地の底: 'F.rumble-low', きらめき: 'F.love-shimmer', 余韻: 'F.love-afterglow', 回想: 'F.memory-in',
  // r1129 録音(CC0・tools/art-sources/se-library/opengameart/README.md)。帯の音の表からも、1打ごとに替えて鳴らす
  扉を叩く録音: 'F.knock-wood-1', 扉を叩く録音2: 'F.knock-wood-2', 扉を叩く録音3: 'F.knock-wood-3', 重い扉を叩く録音: 'F.knock-heavy-1', 重い扉を叩く録音2: 'F.knock-heavy-2',
  振り子の録音: 'F.clock-tick', 振り子の録音2: 'F.clock-tock', 閉まる扉の録音: 'F.door-close', 閉まる扉の録音2: 'F.door-close-2', きしむ扉の録音: 'F.door-creak', 割れるガラスの録音: 'F.glass-break',
  // r1205-055 録音(CC0・tools/battle/xmas-novel-sound-make.js が作る)
  階段を上がる足音の録音: 'F.steps-wood-stairs', 雪の足音の録音: 'F.steps-snow', すき間風の録音: 'F.wind-whistle', ゆっくりの心臓の録音: 'F.heartbeat-slow', 木の床の足音の録音: 'F.steps-wood', 吹きこむ風の録音: 'F.gust', 外の風の録音: 'F.wind-gust-long',
  // 襲われる・死に近づく場面の音(2026-11-29)。鼓動は今ある心臓の音。Q. = 予約の名前: 合成の部品(MH_SE_SYNTH)にその名前ができたら鳴り、まだ無ければ黙って進む
  //   音の中身は効果音の担当が作る(docs/progress/event-xmas-2026/assault-fx/README.md の表)
  鼓動: 'L.heartbeat', 襲撃: 'Q.assault', もみ合い: 'Q.struggle', 耳鳴り: 'Q.ringing', 遠のく: 'Q.fadeAway', 意識が遠のく: 'Q.fadeAway', 最後の息: 'Q.lastBreath',
  //   r1130: 音の中身ができた(素材庫 se-synth.js)。〔音:鼓動〕〔音:倒れる〕は画面が行の様子で替える(遠のく行は弱まる心臓・雪や階段の文は倒れ方)。
  //   はっきり選びたいときは下の名前で
  オルゴール: 'L.musicBox', 荒く叩く: 'L.knockPound', 鼓動が速まる: 'Q.heartbeatRace', 鼓動が弱まる: 'Q.heartbeatFade', 床に倒れる: 'Q.fallFloor', 雪に倒れる: 'Q.fallSnow', 階段を落ちる: 'Q.fallStairs',
  // 手持ちの事件簿の音(79-screen-xmas-novel.jsx の XMAS_NOVEL_SE_SEQ)を名前で選ぶ
  // 亡霊ルートの切り替え(2026-12-02): 落ちたランタンが小さな手に当たる音。専用の音ができるまでは、窓を叩く音の1打で代わりにする
  ランタンが当たる: 'L.knockGlass',
  カチリ: 'S.lock', ガラスを叩く: 'S.glassKnock', ねじ: 'S.winding', // S. = 文から選び直さず、その音のまま
});
// (手紙) … 紙の手紙を赤い字で浮かべる(文の「／」で改行・r1126-058)
// 〔字:驚き〕〔字:恐怖〕〔字:囁き〕〔字:独白〕… 文字の出方(r1126-115 追記10②)。台詞にも帯にも書ける。
//   印の無い行は画面が決める(？？？の声・(小声で)・(心の中で)・驚いた顔の「！」・遺体や赤の帯)。〔字:ふつう〕でその決めを外す
const TX_MARKS = { 驚き: 'shock', 恐怖: 'fear', 怖い: 'fear', 囁き: 'whisper', ささやき: 'whisper', 独白: 'mono', 心の声: 'mono', ふつう: 'plain' };
// 〔紙:招待状〕〔紙:手紙〕〔紙:メモ〕… 書かれた物を読む行(r1126-115 追記10③)。紙が開いて手前に寄り、『』の中の字が紙の上に書かれる。
//   〔紙:宿帳｜ご到着の時刻／今〕のように「｜」(全角)のあとに書くと、紙にはその文を出す(「／」で改行)。物で紙の見た目と字体が替わる
const PAPER_MARKS = { 招待状: 'invite', 黒い招待状: 'invite-black', 手紙: 'letter', 便箋: 'letter', メモ: 'memo', 紙切れ: 'memo', カード: 'card', 黒いカード: 'card-black',
  ノート: 'note', 日記: 'diary', 宿帳: 'ledger', 本: 'page', 頁: 'page', 彫り文字: 'carve', 新聞: 'news' };
// 〔無音〕〔間〕〔間:1.2〕〔ゆっくり〕〔一気に〕… 間と無音の札(r1126-115 追記26 C1)。台詞にも帯にも書ける(画面に出さない)。
//   無音 = その行から場面の終わりまで BGM を切る(環境音は残る)/ 間 = 行を出す前に一拍おく(既定1秒・1.5秒まで。タップで抜ける・既読スキップ中は飛ばす)。
//   効果音のある行に〔無音〕〔間〕を付けると「BGM を切る→一拍→効果音」になる / ゆっくり = 一字ずつ遅く / 一気に = 全部いちどに出す。
//   多いと効かないので、1章(場面の chapter)で札を付けるのは3か所まで(道具が「注意」に出す)
const PAUSE_MAX_MS = 1500;
// 〔演出:衝撃〕〔演出:視界狭まる〕〔演出:鼓動〕〔演出:遠のく〕〔演出:最後の思い〕… 襲われる・死に近づく場面の画面演出(2026-11-29 社長「死ぬまでの描写があっさり」)。
//   台詞にも帯にも書ける(画面に出さない)。一覧と使い方: docs/progress/event-xmas-2026/assault-fx/README.md。画面は 79-screen-xmas-novel.jsx の XMAS_NOVEL_AX
//   その行だけ: 衝撃(赤) 衝撃:白 犯人の影 手 血しぶき 最後の思い / 場面の終わり(か〔演出:戻る〕)まで続く: 視界狭まる ぼやける 傾く 鼓動 遠のく(重ねるほど強く)
const AX_MARKS = { 衝撃: 'hit', '衝撃:赤': 'hit', '衝撃:白': 'hitW', 白い衝撃: 'hitW', 視界狭まる: 'tunnel', 視界が狭まる: 'tunnel', ぼやける: 'blur', 傾く: 'tilt', 鼓動: 'pulse',
  遠のく: 'fade', 意識が遠のく: 'fade', 最後の思い: 'last', 血しぶき: 'splat', 血が飛ぶ: 'splat', 犯人の影: 'culprit', 影: 'culprit', 手: 'hand', 戻る: 'clear', 晴れる: 'clear' };
const takeAxMarks = (s, where) => {
  const ax = [];
  s = String(s || '').replace(/〔演出\s*[:：]\s*([^〕]+)〕/g, (_, v) => {
    String(v).split(/[・、,]+/).map((x) => x.replace(/\s+/g, '')).filter(Boolean).forEach((x) => { const k = AX_MARKS[x]; if (k) ax.push(k); else note(where, `知らない演出の印「${x}」`); });
    return '';
  });
  return { s, ax: [...new Set(ax)] };
};
const takePauseMarks = (s, where) => {
  let hush = false; let wait = 0; let pace = '';
  s = String(s || '').replace(/〔無音〕/g, () => { hush = true; return ''; })
    .replace(/〔間\s*(?:[:：]\s*([0-9.]+)\s*秒?)?\s*〕/g, (_, n) => {
      const v = n ? Number(n) : 1;
      if (!Number.isFinite(v) || v <= 0) { note(where, `間の秒が読めない「${n}」`); return ''; }
      if (v * 1000 > PAUSE_MAX_MS) note(where, `間は1.5秒まで(${v}秒 → 1.5秒)`);
      wait = Math.round(Math.min(PAUSE_MAX_MS, Math.max(200, v * 1000)));
      return '';
    })
    .replace(/〔(ゆっくり|一気に)〕/g, (_, n) => { pace = n === 'ゆっくり' ? 'slow' : 'fast'; return ''; });
  return { s, hush, wait, pace };
};
// 〔主人公:きゅうこ〕… この行から主人公(名札)を替える(2026-12-02・亡霊ルート)。〔主人公:主役〕で A1 で選んだ主役へ戻す。
//   画面は、その行で名札が前の主人公の名前から雪に溶けるように替わり、選択肢の枠がその人の色になる。周のフラグ f_pov に入る(79-xmas-novel-engine.jsx の XMAS_NOVEL_POV_IDS)
//   替えられる人は POV_OK だけ(エンジンの並びと同じ。足すときは両方に)
const POV_OK = ['kyuko'];
// 〔白い静寂〕〔白い静寂:3〕… 画面が雪の白に溶け、曲も環境音も消える(帯の行だけ・文は書かなくてよい)。数は無音の拍(既定3・1〜5)。
//   拍のあと、その行の〔音:…〕を1回鳴らして、少しおいて次の行へ進む(タップで拍を飛ばして音へ)。白は次の白くない行でゆっくり戻る
const takePovMarks = (s, where) => {
  let pov; let ws = 0;
  s = String(s || '').replace(/〔主人公\s*[:：]\s*([^〕]+)〕/g, (_, n) => {
    const k = n.trim();
    if (k === '主役') { pov = ''; return ''; }
    const w = speakerOf(k).w;
    if (w && POV_OK.includes(w)) pov = w; else note(where, `主人公に替えられない人「${k}」(替えられるのは ${POV_OK.join('・')})`);
    return '';
  }).replace(/〔白い静寂\s*(?:[:：]\s*([0-9]+)\s*拍?)?\s*〕/g, (_, n) => {
    const v = n ? Number(n) : 3;
    if (!Number.isFinite(v) || v < 1 || v > 5) note(where, `白い静寂の拍は1〜5(${n})`);
    ws = Math.max(1, Math.min(5, Number.isFinite(v) ? v : 3));
    return '';
  });
  return { s, pov, ws };
};
const putPauseMarks = (row, pm) => { if (typeof pm.pov === 'string') row.pov = pm.pov; if (pm.ws) row.ws = pm.ws; if (pm.hush) row.hush = 1; if (pm.wait) row.wait = pm.wait; if (pm.pace) row.pace = pm.pace; if (pm.ax && pm.ax.length) row.ax = pm.ax; return row; };
const takeTextMarks = (s, where) => {
  let tx = ''; let paper = null;
  const pm = takePauseMarks(s, where); s = pm.s;
  const vm = takePovMarks(s, where); s = vm.s; if (typeof vm.pov === 'string') pm.pov = vm.pov; if (vm.ws) pm.ws = vm.ws;
  const am = takeAxMarks(s, where); s = am.s; if (am.ax.length) pm.ax = am.ax;
  s = String(s || '').replace(/〔字\s*[:：]\s*([^〕]+)〕/g, (_, n) => { const k = TX_MARKS[n.trim()]; if (k) tx = k; else note(where, `知らない字の印「${n.trim()}」`); return ''; })
    .replace(/〔紙\s*[:：]\s*([^〕|｜]+)(?:[|｜]([^〕]*))?〕/g, (_, n, x) => { const k = PAPER_MARKS[n.trim()]; if (k) paper = x && x.trim() ? { k, x: x.trim() } : { k }; else note(where, `知らない紙の印「${n.trim()}」`); return ''; })
    .replace(/\s{2,}/g, ' ').trim();
  return { s, tx, paper, pm };
};
const ENDING_KIND = { G: 'good', N: 'normal', B: 'bad', A: 'another', X: 'forced', M: 'accuse', K: 'accuse', O: 'omake', L: 'unsolved' }; // K・L は r1126-108(動機ちがいの名指し・迷宮入り)
// ID で決まる種類(先頭の英字と違う物)。END-G2 は真ルートの終章の選びまちがい「真相のその先」(r1126-108 第3弾)
const ENDING_KIND_ID = { 'END-G2': 'truebad',
  // 助手が解く道の失敗(r1126-115 追記20): …2 = 推理を外す(名指し)・…3 = 倒れる / 間に合わない
  'END-DM2': 'accuse', 'END-DM3': 'truebad', 'END-DK2': 'accuse', 'END-DK3': 'forced', 'END-DE2': 'accuse', 'END-DE3': 'forced',
  'END-G3': 'truebad',
  // 外した道の閉じこもりの夜(2026-12-02): 犠牲の道の2回目の推理の結末
  'END-NK': 'normal', 'END-AK': 'another', 'END-BK': 'bad' }; // END-G3 … 序章の真相のその先(r1126-115 追記32) // I … もしもの道(真グッドのあとだけ・r1126-108 第4弾)の END-I1〜I3
// もしもの話(r1126-115): 別ジャンルの話は ifroute、助手の視点の編は pov。id の頭文字は if-routes-r1126-115/README.md の割り振り表で決める
Object.assign(ENDING_KIND, { I: 'ifroute', R: 'ifroute', H: 'ifroute', T: 'ifroute', W: 'ifroute', Y: 'ifroute', U: 'ifroute', PD: 'pov', PM: 'pov', PK: 'pov', PE: 'pov', PO: 'pov', PQ: 'pov' });
// 助手が推理を引っ張る道(r1126-115 追記19): みゅあ DM・きき DK・えるびん DE。割り振りは docs/progress/event-xmas-2026/detective-routes/ALLOCATION.md
Object.assign(ENDING_KIND, { DM: 'detective', DK: 'detective', DE: 'detective' });
// 途中で主役が変わる道 M7(後半の2回目の推理を助手が引っ張る): ノーマルグッドの助手版 END-DMN1・END-DKN1
Object.assign(ENDING_KIND, { DMN: 'normal', DKN: 'normal' });
// 別の犯人の道「十三人目の黒いサンタ」(r1126-115 追記32 N12): J1・J2 はもしも、J3 は犯人編(イチーカの視点の編)、J4 はこの世界の強制バッド
Object.assign(ENDING_KIND, { J: 'ifroute' });
Object.assign(ENDING_KIND_ID, { 'END-J3': 'pov', 'END-J4': 'forced' });
// ワトソンくんが犯人の道「記録係の聖夜」(r1126-115 追記33): END-Z1・Z2(どちらも全滅)。台本は arcs/Z-watson.md
Object.assign(ENDING_KIND, { Z: 'ifroute' });
// 最期の頁(r1130): 本編で見つかるだけだった死を、本人の目で読む視点の編 END-V1〜V3。台本は arcs/V-saigo.md
Object.assign(ENDING_KIND, { V: 'pov' });
// 影だけの夜(ピンクのしおり・2026-11-30): END-S1〜。台本は arcs/S-kage-dake.md
Object.assign(ENDING_KIND, { S: 'ifroute' });
// カノンの亡霊(雪の栞・r1202-013): END-KG1〜KG4。台本は arcs/KG-kanon-no-bourei.md
Object.assign(ENDING_KIND, { KG: 'ifroute' });
const CHAPTER_NO = { 序章: 0, 終章: 9 };

const warn = [];
const note = (where, msg) => warn.push(`${where}: ${msg}`);

// ---- 小さな読み取り ----
const stripMd = (s) => String(s || '').replace(/\*\*/g, '').replace(/`/g, '').trim();
const parseCond = (src) => {
  const s = stripMd(src);
  if (!s) return null;
  const any = s.split(/\s*(?:または|\|\||\|| or )\s*/).map((part) => ({
    all: part.split(/\s*(?:かつ|&&|&|、|,| and )\s*/).map((a) => {
      // end_G … そのエンディングを見たことがある(エンドヒストリー)なら 1(r1126-062 おまけの選択肢)
      const m = a.match(/^(f_\w+|score|clues|end_[A-Z]+\d*|bm_[a-z]+|rd_[A-Za-z0-9_]+|acc_[a-z]+|cl_[^\s=<>!]+)\s*(>=|<=|!=|=|>|<)\s*(-?\d+)$/);
      if (!m) { if (a) note('条件', `読めない「${a}」(f_xxx=1 / score>=7 の形)`); return null; }
      return { k: m[1], op: m[2], v: Number(m[3]) };
    }).filter(Boolean),
  })).filter((g) => g.all.length);
  return any.length ? { any } : null;
};
const parseSets = (src) => String(src || '').split(/\s*[,、]\s*/).map((a) => {
  const m = a.trim().match(/^(f_\w+)\s*(\+=|-=|=)\s*(-?\d+)$/);
  if (!m) { if (a.trim()) note('フラグ', `読めない「${a}」(f_xxx=1 / f_xxx+=1 の形)`); return null; }
  return { k: m[1], op: m[2], v: Number(m[3]) };
}).filter(Boolean);
// 「(→C3-2へ)」の行き先
const takeTo = (text) => {
  let to = null;
  const t = String(text).replace(/[(（]\s*→\s*([A-Za-z0-9\-]+)\s*へ?[^)）]*[)）]/g, (_, id) => { to = id; return ''; }).trim();
  return { text: t, to };
};
// 台詞の「」を外す。」のあとの(…)はト書き(note)
const cleanLine = (raw) => {
  let s = String(raw || '').trim();
  let lead = '';
  const leadM = s.match(/^[(（]([^)）]*)[)）]\s*(?=「)/);
  if (leadM) { lead = leadM[1]; s = s.slice(leadM[0].length); }
  if (s.startsWith('「')) {
    const end = s.lastIndexOf('」');
    if (end > 0) {
      const body = s.slice(1, end);
      const rest = s.slice(end + 1).trim().replace(/^[(（]|[)）]$/g, '').trim();
      return { text: body, note: [lead, rest].filter(Boolean).join(' ') };
    }
  }
  return { text: s, note: lead };
};
const speakerOf = (name) => {
  const n = stripMd(name);
  if (/^[？?]{3}$/.test(n)) return { secret: true };
  if (n === '全員' || n === 'みんな') return { n, crowd: true };
  // 過去編だけの人は名前だけ(「ももすけの母」を、頭の「ももすけ」で本人の顔にしない)
  if (PAST_SPEAKERS.includes(n)) return { n };
  const hit = SPEAKERS.find(([ja]) => n === ja || n.startsWith(ja));
  return hit ? { w: hit[1] } : { n };
};

// ---- 立ち絵の見せ方(r1126-067) ----
//  〔立ち:寄り〕胸から上を大きく(緊迫・告白・推理の決め台詞・泣く所) / 〔立ち:ふだん〕頭から腰(既定) / 〔立ち:引き〕全身を小さめ(登場・集まる所・離れて立つ所)
//  場面の見出しの行に書くと場面ぜんぶ、台詞の行に書くとその行だけ(行の印が場面の印より強い)
const FRAME_MARK = /〔\s*立ち\s*[:：]\s*([^〕]+?)\s*〕/g;
const FRAMES = { 寄り: 'close', ふだん: 'normal', 引き: 'far' };
const frameOf = (k, where) => { const f = FRAMES[String(k).trim()]; if (!f) note(stripMd(where || ''), `立ち絵の印「${k}」が分からない(寄り・ふだん・引き)`); return f || ''; };

// ---- 場面の見出し ----
//  第4案: | | **C3-1a 雪の上の影** | | 条件: f_kuroba=0 / 曲: 怖 / 背景: 雪原 / 次: C3-2 |
//  第3案(序章): | | **場面1** | | **いつもの広場**(曲: 日・背景: `monhero_plaza`) |
const parseSceneHead = (cells, chapter, seq) => {
  const head = stripMd(cells[1]);
  // 〔立ち:寄り〕〔立ち:引き〕… この場面の立ち絵の見せ方(r1126-067)。印が無ければ「ふだん」(頭から腰)
  let frame = '';
  const info = stripMd(cells[3]).replace(FRAME_MARK, (_, k) => { frame = frameOf(k, cells[1]); return ''; }).trim();
  let id; let title;
  const m = head.match(/^((?:C\d+-[0-9A-Za-z]+)|(?:END-[A-Z]+\d*(?:-[0-9A-Za-z]+)*)|(?:[A-Z]{2,}\d*-[0-9A-Za-z-]+))\s*(.*)$/);
  if (m) { id = m[1]; title = m[2].trim(); }
  else {
    const n = head.match(/場面\s*(\d+)/);
    id = `${chapter.id}-${n ? n[1] : seq}`;
    title = info.replace(/[(（].*$/, '').trim();
  }
  const kv = {};
  const keys = [...info.matchAll(/(条件|曲|背景|次|時刻|影絵)\s*[:：]/g)]; // 影絵 … 「影絵: 桃」で人物を全員ピンクのシルエットにする(ピンクのしおり・2026-11-30) // 時刻 … 正典の区間(CANON.md・xmas-canon-check.js が見る。ゲームでは使わない)
  keys.forEach((k, i) => {
    const from = k.index + k[0].length;
    const to = i + 1 < keys.length ? keys[i + 1].index : info.length;
    kv[k[1]] = info.slice(from, to).replace(/[\s/・)）]+$/, '').replace(/^[\s(（]+/, '').trim();
    // 背景は「2階の廊下(夜)」の閉じ括弧まで残す(削ると「2階の廊下(夜」と崩れた指定になっていた)。閉じすぎの括弧だけ落とす
    if (k[1] === '背景') {
      let v = info.slice(from, to).replace(/[\s/・]+$/, '').replace(/^[\s(（]+/, '').trim();
      const bal = (s) => (s.match(/[(（]/g) || []).length - (s.match(/[)）]/g) || []).length;
      while (/[)）]$/.test(v) && bal(v) < 0) v = v.slice(0, -1).trim();
      kv[k[1]] = v;
    }
  });
  const bgmRaw = kv['曲'] || '';
  let bgm = null;
  if (bgmRaw) {
    const idm = bgmRaw.split(/→/)[0].match(/[a-z][a-z0-9_]+/);
    if (idm) bgm = idm[0];
    else if (/★/.test(bgmRaw)) bgm = 'melo_kiss_mystery';
    else {
      const mark = Object.keys(BGM_MARKS).find((k) => bgmRaw.split(/→/)[0].trim().startsWith(k));
      if (mark) bgm = BGM_MARKS[mark]; else note(id, `曲の印「${bgmRaw}」が分からない`);
    }
  }
  // 条件が文で書いてある場面(「Q7a でドラを選んだ」など)は、問いの行き先でだけ入る場面(jumpOnly)にする
  const condSrc = kv['条件'] || '';
  const condOk = /^[\sf_\w=<>!&|,、]*$|かつ|または/.test(condSrc) && /f_\w+|score|clues/.test(condSrc);
  const cond = condSrc && condOk ? parseCond(condSrc) : null;
  const nextRaw = (kv['次'] || '').trim();
  // 「G-10(そのままクリスマス会へ)」のように、ID のうしろの覚え書きは読み飛ばす
  // 「「選択の直前からやり直す」で A2 へ」… やり直しの行き先(選択の行)
  // 助手が解く道の選択(ADE1・ADX40 など・r1126-115 追記19)も、やり直しの行き先にできる
  const retryM = nextRaw.match(/やり直す[^A-Z]*?([AQ](?:[A-Z]{1,3})?\d+[a-z]*)\s*へ/);
  const nextTok = retryM ? retryM[1] : (nextRaw.match(/^([A-Za-z0-9][0-9A-Za-z-]*)/) || [])[1] || '';
  const next = /^(C\d+-[0-9A-Za-z]+|END-[A-Z]+\d*(?:-[0-9A-Za-z]+)*|END|Q\d+[a-z]+|A(?:[A-Z]{1,3})?\d+[a-z]*|[A-Z]{2,}\d*-[0-9A-Za-z-]+|[A-Z]-\d+[a-z0-9]*)$/.test(nextTok) ? nextTok : null;
  // カーテンコールの差しこみ: 「END-G の G-9 のあと」「END-N のあと」
  const afterM = condSrc.match(/(END-[A-Z]+)(?:\s*の\s*([A-Z]-[0-9a-z]+))?\s*のあと/);
  const bgRaw = (kv['背景'] || '').split(/→/)[0].trim();
  const scene = { id, chapter: chapter.id, title, cond, bgm, bg: bgRaw || null, next, rows: [] };
  if (frame && frame !== 'normal') scene.frame = frame;
  if (condSrc && !cond) scene.jumpOnly = true;
  if (/^外側/.test(info)) scene.outside = true; // ゲームの外(助手たち本人)の場面
  if (/^桃/.test(kv['影絵'] || '')) scene.pink = true; // ピンクのしおりの話: 人物を全員ピンクのシルエット・背景を淡い桃色に(79-screen-xmas-novel.jsx)
  // 過去編(真グッドを見たあと「章から」で読む章)の場面は、並びでは入らない。最後の場面のあとは起動画面へ戻る(r1126-046)
  if (chapter.past) { scene.past = true; scene.jumpOnly = true; }
  if (afterM) scene.after = { scene: afterM[1], row: afterM[2] || null };
  // 「次: おしまい」のエンディングは、すぐうしろの場面が外側(OUT-*)のときだけ続ける(r1126-108: END-K1 のあとに C10-L が流れていた)
  if (/^おしまい/.test(nextRaw)) scene.stopHere = true;
  // カーテンコールの場面(題か ID に「カーテンコール」「CC」)。エンディングの場面の「次」でつなぐ
  if (/カーテンコール/.test(title) || /(^|-)CC(-|$)/.test(id)) scene.curtain = true;
  const em = !scene.curtain && id.match(/^END-([A-Z]+)\d*$/);
  if (em) {
    // 名前は見出しの題か、「### END-G 真グッド「…」」の小見出しから
    const src = title || (chapter.endingNames && chapter.endingNames[id]) || '';
    const nameM = src.match(/^([^「『]*?)\s*[「『]([^」』]*)[」』]/);
    scene.ending = { id, kind: ENDING_KIND_ID[id] || ENDING_KIND[em[1]] || 'normal', label: nameM ? nameM[1].trim() : '', name: nameM ? nameM[2] : src };
  }
  return scene;
};

// ---- 選択の行 ----
//  突きつけ / 人を選ぶ / 行動 / やり直しのない推理(行き先の書き添え「(ドラ → C7-A へ。きゅうこ → Q7m へ。ほか → C7-B へ)」がある問い)
const CIRCLED = '①②③④⑤⑥⑦⑧⑨';
// 「(… → … へ。…)」の書き添えを切り出す(中に括弧があってもよい)
const takeRouteNote = (seg) => {
  const arrow = seg.indexOf('→');
  if (arrow < 0) return { seg, note: '' };
  const open = Math.max(seg.lastIndexOf('(', arrow), seg.lastIndexOf('（', arrow));
  if (open < 0) return { seg, note: '' };
  if (!seg.slice(open + 1, arrow).trim()) return { seg, note: '' }; // 「(→5-3-7 へ)」は選択肢の行き先(書き添えではない)
  return { seg: seg.slice(0, open).trim(), note: seg.slice(open + 1).replace(/[)）]\s*$/, '') };
};
const routeKeyOf = (lhs) => {
  const t = lhs.replace(/[(（][^)）]*[)）]/g, '').trim();
  if (/^(ほかの人|ほか|それ以外|そのほか)$/.test(t)) return '*';
  if (/まだ決めない/.test(t)) return '__undecided';
  const c = CIRCLED.indexOf(t[0]);
  if (c >= 0 && t.length === 1) return `o${c}`;
  const sp = speakerOf(t);
  return sp.w || null;
};
const parseRoutes = (note, where) => {
  const route = {};
  note.split(/。/).forEach((part) => {
    const m = part.match(/^(.*?)→\s*(.*)$/);
    if (!m) return;
    const to = (m[2].match(/(C\d+-[0-9A-Za-z]+|END-[A-Z]+\d*|Q\d+[a-z]+)/) || [])[1];
    if (!to) return;
    m[1].split(/[・、,]/).forEach((l) => { const k = routeKeyOf(l.trim()); if (k) route[k] = to; else if (l.trim()) note && notes(where, `行き先の「${l.trim()}」が分からない`); });
  });
  return route;
};
const notes = (where, msg) => note(where, msg);
// 1回目の推理の3段目・4段目(手口・決め手・r1126-115 追記37)は成績に数えない(今までの「一発で当てた数」と保存の first の意味を変えない)
const NOSCORE = /2回目|推理の問い⑦|数えない|3段目|4段目/;
const parseQuestion = (id, raw) => {
  const text = stripMd(raw);
  let segs = text.split(/\s+\/\s+/);
  const last = takeRouteNote(segs[segs.length - 1]);
  segs[segs.length - 1] = last.seg;
  const tagText = (segs[0].match(/^((?:【[^】]*】\s*)*)/) || ['', ''])[1];
  let prompt = segs[0].slice(tagText.length).trim();
  const pc = cleanLine(prompt.replace(/[(（][^)）]*[)）]\s*$/, '')); prompt = pc.text;
  const isAction = /^A/.test(id) || /【行動|動機を選ぶ/.test(tagText);
  const isPerson = !isAction && /人を選ぶ|1段目/.test(tagText);
  const firstM = tagText.match(/一発目で決まる[\s:：]*(f_\w+)?/);
  const q = { t: 'q', id, kind: isAction ? 'action' : isPerson ? 'person' : 'present', x: prompt, replies: {} };
  const label = (tagText.match(/【([^】]*)】/) || [])[1];
  if (label) q.label = label.replace(/・?一発目で決まる[\s:：]*(f_\w+)?/, '').replace(/・?人を選ぶ/, '').replace(/・?動機を選ぶ/, '').trim();
  if (/最後の問い|1回目の推理/.test(tagText)) q.group = 'final';
  // 【寄り道】… エンドの無い小さな分かれ道(数行で元の道へ戻る)。地図に点線の□で出す(r1126-108 第3弾)
  if (/【寄り道】/.test(tagText)) q.detour = true;
  if (!/^A/.test(id) && !NOSCORE.test(tagText)) q.score = true;
  if (firstM) { q.first = firstM[1] || null; if (!firstM[1]) note(id, '【一発目で決まる】のフラグの名前が無い(【一発目で決まる f_kuroba】の形)'); }
  if (last.note) { q.route = parseRoutes(last.note, id); q.once = true; }
  // 「まちがえても進む」「候補: A・B・C」(r1126-099 追記1)。どちらも【正解】より前に書く。答えの読み取りには入れない
  const rest = segs.slice(1).filter((sg) => {
    if (/^まちがえても進む/.test(sg)) { q.pass = true; return false; }
    const nm = sg.match(/^候補\s*[:：]\s*(.+)$/);
    if (nm) { q.narrow = nm[1].split(/[・、,]/).map((v) => v.replace(/[【】]/g, '').trim()).filter(Boolean); return false; }
    return true;
  });
  if (isAction) {
    q.options = rest.filter((o) => !/^正解の手がかり/.test(o)).map((o, i) => {
      let t = o; const opt = {};
      if (/【正解】/.test(t)) { (q.answer = q.answer || []).push(i); t = t.replace(/【正解】/g, ''); }
      // 【二周目】… 解放された選択肢に印(✦)を付ける。付けなければ印なし(わざと気づかせない・r1126-115)
      if (/【二周目】/.test(t)) { opt.mark = 1; t = t.replace(/【二周目】/g, ''); }
      // 【もしも】… もしもの道の入口(r1126-108 第4弾)。金の文字で出し、下に「なぜか、そうしなければいけない気がする」
      if (/【もしも】/.test(t)) { opt.gold = 1; t = t.replace(/【もしも】/g, ''); }
      // 【最期の頁】(r1130 視点の編 END-V1〜V3): 真エンドのあとだけ出る道なので、もしもと同じ金の文字にする(印の字は残す)。過去編の入口の決まり(②から先が金)にも合う
      if (/【最期の頁】/.test(t)) opt.gold = 1;
      t = t.replace(/\[([^\]]*)\]/g, (_, c) => { opt.c = parseCond(c); return ''; });
      t = t.replace(/\{([^}]*)\}/g, (_, c) => { opt.set = parseSets(c); return ''; });
      const tt = takeTo(t); if (tt.to) opt.to = tt.to;
      opt.x = tt.text.replace(new RegExp(`^[${CIRCLED}]\\s*`), '').trim();
      return opt;
    });
    if (!q.options.length) note(id, '行動の選択肢が無い(「 / 」で区切る)');
    if (!q.answer) delete q.score;
    return q;
  }
  const answers = [];
  if (isPerson && rest.length > 2) {
    // 人の名前を並べて書く形(Q7a): 【正解】の付いた人が正解。人でない物(「まだ決めない」)は選択肢を足す
    rest.forEach((o) => {
      const ok = /【正解】/.test(o);
      const name = o.replace(/【正解】/g, '').trim();
      const sp = speakerOf(name.replace(/[(（].*$/, ''));
      if (sp.w) { if (ok) answers.push(sp.w); }
      else if (name) (q.extra = q.extra || []).push({ key: /まだ決めない/.test(name) ? '__undecided' : `x${(q.extra || []).length}`, x: name.replace(/[(（]([^)）]*)[)）]/, '($1)') });
    });
  } else {
    let inAnswer = false;
    rest.forEach((sg) => {
      if (/【正解】/.test(sg)) inAnswer = true;
      if (inAnswer) sg.replace(/^.*【正解】/, '').split(/\s*[/／]\s*/).forEach((a) => { const v = a.replace(/[【】]/g, '').replace(/^正解の手がかり\s*[:：]\s*/, '').trim(); if (v) answers.push(isPerson ? (speakerOf(v).w || v) : v); });
    });
  }
  q.answer = answers;
  if (!answers.length) note(id, '【正解】が無い');
  return q;
};

// ---- パネルの文 ----
const PANEL_NAMES = SPEAKERS.filter(([, id]) => id !== 'watson');
const panelOpsOf = (text) => {
  const hits = [];
  PANEL_NAMES.forEach(([ja, id]) => { let i = text.indexOf(ja); while (i >= 0) { hits.push({ at: i, end: i + ja.length, id }); i = text.indexOf(ja, i + ja.length); } });
  hits.sort((a, b) => a.at - b.at);
  const kindOf = (seg) => (/色が戻|白い花が消え|バツが消え/.test(seg) ? 'normal' : /白い花|赤いバツ|バツ|暗く|暗い/.test(seg) ? 'dead' : /行方不明/.test(seg) ? 'missing' : /けが/.test(seg) ? 'hurt' : '');
  const ops = []; let group = [];
  hits.forEach((h, i) => {
    const seg = text.slice(h.end, i + 1 < hits.length ? hits[i + 1].at : text.length);
    group.push(h.id);
    if (/^[\s・、とも]*$/.test(seg) && i + 1 < hits.length) return; // 並んだ名前は、次の名前の文と同じ
    const k = kindOf(seg.split(/。/)[0]);
    if (k) group.forEach((id) => ops.push({ id, st: k }));
    group = [];
  });
  return ops;
};

// ---- 行 ----
const parseRow = (cells, where) => {
  const idCell = stripMd(cells[0]);
  const who = stripMd(cells[1]);
  const face = stripMd(cells[2]);
  let frame = '';
  const raw = String(cells[3] || '').replace(FRAME_MARK, (_, k) => { frame = frameOf(k, where); return ''; }).trim();
  let id = idCell; let cond = null;
  const cm = idCell.match(/^(.*?)\[([^\]]+)\]$/);
  if (cm) { id = cm[1]; cond = parseCond(cm[2]); }
  // あつ派/ソラシド派(番号の末尾 a / s・第1章の A1 の1つめ/2つめ)。
  //   本編の 7-1-3a のほか、強制バッドの 2-X-4a・場面の 7-A-1a・エンドの G-17a・外側の OUT-G-3a も(r1126-043 主役の書き分け)
  else if (/^(?:[A-Z]+\d*-|\d+-)(?:[0-9A-Z]+-)*\d+a$/.test(idCell)) cond = { any: [{ all: [{ k: 'f_A1', op: '=', v: 1 }] }] };
  else if (/^(?:[A-Z]+\d*-|\d+-)(?:[0-9A-Z]+-)*\d+s$/.test(idCell)) cond = { any: [{ all: [{ k: 'f_A1', op: '=', v: 2 }] }] };
  // 結びの一言(末尾 g3 = 7問とも / g2 = 4〜6問 / g1 = 3問以下)
  else if (/g3$/.test(idCell)) cond = { any: [{ all: [{ k: 'score', op: '>=', v: 7 }] }] };
  else if (/g2$/.test(idCell)) cond = { any: [{ all: [{ k: 'score', op: '>=', v: 4 }, { k: 'score', op: '<=', v: 6 }] }] };
  else if (/g1$/.test(idCell) && /^[A-Z]-/.test(idCell)) cond = { any: [{ all: [{ k: 'score', op: '<=', v: 3 }] }] };
  const row = { id: idCell };
  if (cond) row.c = cond;
  // 条件つきの選択の行(`A7[f_A1=2]`)は、問いのIDを条件の前まで(f_A7。保存の正規化 /^f_\w+$/ で消えない・r1126-077)
  if (who === '選択') return { ...parseQuestion(id, raw), ...(cond ? { c: cond } : {}), id: cm ? id : idCell };
  if (who === '帯' || who === '演出') {
    const tm = takeTextMarks(stripMd(raw), where);
    let s = tm.s; const fx = [];
    // 〔遺体:黒羽〕… 亡くなっているのが見つかる行。その人の立ち絵を黒い影にして倒し、血だまりを広げる(r1126-065)。
    //   〔遺体:主役〕〔遺体:相手〕は A1 で選んだ方 / 選ばなかった方(画面が f_A1 で決める)。行の頭か末尾に書く
    //   〔遺体:あつ・きゅうこ〕のように「・」「、」で並べると、同じ画面に全員の影を並べる(1人目が手前。2026-11-29 社長「二人で死んでるときはふたりの絵も入れたほうがいい」)
    let body = ''; const bodyWith = [];
    s = s.replace(/〔遺体\s*[:：]\s*([^〕]+)〕/g, (_, n) => {
      String(n).split(/[・、,]+/).map((x) => x.trim()).filter(Boolean).forEach((k) => {
        const w = k === '主役' ? 'lead' : k === '相手' ? 'partner' : (PAST_BODIES[k] || speakerOf(k).w);
        if (!w) { note(where, `遺体の印の人が分からない「${k}」`); return; }
        if (!body) body = w; else if (w !== body && !bodyWith.includes(w)) bodyWith.push(w);
      });
      return '';
    }).trim();
    // 〔死:黒羽｜裏口の外の雪原｜雪の上で、うつ伏せのまま〕… 「遺された影」(死の図鑑・r1126-115 追記34)に綴じる行。
    //   人｜場所｜様子(短く・傷は書かない)。人は名前か 主役 / 相手、絵の無い人は名前の文字(「12年前の人」)。
    //   結末で起きた死は結末ごとに1件(同じ場面で 主役 の a / s の行に同じ印を付けると1件にまとまる)
    let death = null;
    s = s.replace(/〔死\s*[:：]\s*([^〕]+)〕/g, (_, v) => {
      const [who = '', place = '', how = ''] = v.split(/[｜|]/).map((x) => x.trim());
      if (!who || !place || !how) { note(where, `死の印は「人｜場所｜様子」の3つ: 〔死:${v}〕`); return ''; }
      const sp = who === '主役' ? { w: 'lead' } : who === '相手' ? { w: 'partner' } : speakerOf(who);
      death = { ...(sp.w ? { w: sp.w } : { n: who }), p: place, h: how };
      return '';
    }).trim();
    // 〔血なし〕… 遺体の行で、血だまりと床の赤みを出さない(凍えて・首を絞められて亡くなった場面。2026-11-28 ミハリの総点検 5番)
    let noBlood = false;
    s = s.replace(/〔血なし〕/g, () => { noBlood = true; return ''; }).trim();
    // 〔音:鐘〕〔音:時計〕〔音:手紙〕… その行で鳴らす効果音(r1126-066)。鐘は「ボーン」、時計は「カチ」の数だけ鳴らす(3回まで)。
    //   〔音:鐘×2〕のように回数も書ける。行のどこに書いてもよい(画面には出さない)
    let snd = ''; let sndN = 0;
    s = s.replace(/〔音\s*[:：]\s*([^〕×xX]+?)\s*(?:[×xX]\s*(\d+))?\s*〕/g, (_, n, c) => {
      const k = SOUND_MARKS[n.trim()];
      if (!k) { note(where, `知らない音の印「${n.trim()}」`); return ''; }
      snd = k; sndN = c ? Number(c) : 0;
      return '';
    }).trim();
    if (snd && !sndN) sndN = snd === 'bell' ? (s.match(/ボーン/g) || []).length : snd === 'tick' ? (s.match(/カチ(?![リャッ])/g) || []).length : 1;
    for (;;) {
      const m = s.match(/^[(（]([^)）]+)[)）]\s*/);
      if (!m || !FX_TAGS[m[1]]) break;
      fx.push(FX_TAGS[m[1]]); s = s.slice(m[0].length);
    }
    // (演出:赤いにじみ)(演出:赤く光る)(演出:倒れた影)… 死ぬ場面の演出(社長 2026-11-26「文章ははっきり、絵は演出で」)。文のどこにあってもよい
    s = s.replace(/[(（]演出\s*[:：]\s*([^)）]+)[)）]/g, (_, w) => {
      w.split(/[・、,\s]+/).forEach((x) => { const k = /にじみ|血/.test(x) ? 'bleed' : /倒れた影|倒れ/.test(x) ? 'fallen' : /赤/.test(x) ? 'red' : /暗転/.test(x) ? 'dark' : /白/.test(x) ? 'white' : /ゆれ|揺れ/.test(x) ? 'shake' : ''; if (k) fx.push(k); else if (x) note(where, `知らない演出「${x}」`); });
      return '';
    }).trim();
    // 文の中の(…幕が下りる)(…幕が上がる)も演出(「(効果音)パチパチ……(幕が下りる)」「カーン(開演の鐘。幕が上がる)」)
    if (/幕が(下|お)りる/.test(s)) fx.push('curtainDown');
    if (/幕が(上|あ)がる/.test(s)) fx.push('curtainUp');
    // 終わりの(…)は書いた人への覚え(画面に出さない)。「出す」「画面」「声の主」「確認」「幕が」を含むものだけ外す
    s = s.replace(/[(（][^)）]*(出す|画面|声の主|確認|ここ|幕が|やり直す)[^)）]*[)）]\s*$/, '').trim();
    if (!s && !fx.some((f) => f !== 'band') && !tm.pm.ws && typeof tm.pm.pov !== 'string') return null; // 書いた人への覚えだけの帯は出さない(「(帯)」の印だけ残った空の帯も出さない)
    row.t = 'band'; row.x = s;
    const uniq = [...new Set(fx.filter((f) => f !== 'band'))];
    if (uniq.length) row.fx = uniq;
    if (body) row.body = body;
    if (body && bodyWith.length) row.bodyWith = bodyWith;
    if (body && noBlood) row.noBlood = true;
    if (death) row.death = death;
    if (frame) row.f = frame;
    if (tm.tx) row.tx = tm.tx;
    if (tm.paper) row.paper = tm.paper;
    putPauseMarks(row, tm.pm);
    // 鐘・時を打つは 13 打まで書ける(〔音:鐘×12〕・r1130)。ほかは 3 まで
    if (snd) { row.se = snd; const c = Math.max(1, Math.min(/^(bell|F\.clock-strike)$/.test(snd) ? 13 : 3, sndN || 1)); if (c > 1) row.seN = c; }
    else if (fx.includes('se')) row.se = /パチパチ|拍手/.test(s) ? 'clap' : /悲鳴|ドン|バタン|ガタン|ブツン|ザザッ/.test(s) ? 'impact' : /オルゴール|♪/.test(s) ? 'music' : 'tap';
    return row;
  }
  if (who === '手がかり') {
    const m = stripMd(raw).match(/^【([^】]+)】\s*(.*)$/);
    if (!m) { note(where, `手がかりの名前が【】で書かれていない: ${raw.slice(0, 30)}`); return null; }
    let d = m[2].trim(); let add = false;
    if (/^[(（]書き足し[^)）]*[)）]/.test(d)) { add = true; d = d.replace(/^[(（]書き足し[^)）]*[)）]\s*/, ''); }
    return { ...row, t: 'clue', clue: m[1].trim(), x: d, ...(add ? { add: true } : {}) };
  }
  if (who === '並び') {
    const s = stripMd(raw);
    // 文で書いたパネルの変わり方(「黒羽のパネルが暗くなり、赤いバツ」「えるびんに「けが」の札」「きゅうこの赤いバツが消え、色が戻る」。前の書き方の「白い花」も読む・r1126-053)。
    //   名前ごとに、次の名前までの文で決める(「黒羽・白瀬も暗いパネルと赤いバツ」のように並んだ名前は同じ扱い)。強さ: 色が戻る > 亡くなった > 行方不明 > けが
    const ops = panelOpsOf(s);
    const stamp = /のこらず|すべてに|みんな暗い/.test(s) && /判/.test(s) ? 'all' : /1枚|また1枚/.test(s) && /判/.test(s) ? 1 : 0;
    if (ops.length || stamp) return { ...row, t: 'panel', x: '', ops, ...(stamp ? { stamp } : {}) };
    const pick = (label) => { const m = s.match(new RegExp(`${label}\\s*[:：]\\s*([^/(（]+)`)); return m ? m[1].split(/[・、,\s]+/).map((n) => speakerOf(n).w).filter(Boolean) : []; };
    const old = s.match(/白黒のパネル\s*[:：]\s*([^)）]+)/);
    const missing = [...pick('行方不明'), ...(old ? old[1].split(/[・、,\s]+/).map((n) => speakerOf(n).w).filter(Boolean) : [])];
    return { ...row, t: 'panel', x: s.replace(/[(（][^)）]*[)）]/g, '').trim(), missing, hurt: pick('けが'), dead: pick('亡くなった') };
  }
  if (who === 'フラグ') return { ...row, t: 'flag', set: parseSets(stripMd(raw)) };
  // 台詞
  const sp = speakerOf(who);
  const lm = takeTextMarks(stripMd(raw), where);
  const { text, note: memo } = cleanLine(lm.s);
  const line = { ...row, t: 'line', ...sp, x: text };
  if (lm.tx) line.tx = lm.tx;
  if (lm.paper) line.paper = lm.paper;
  putPauseMarks(line, lm.pm);
  if (frame) line.f = frame;
  if (sp.n && !sp.crowd && !PAST_SPEAKERS.includes(sp.n)) note(where, `知らない話し手「${sp.n}」(名前だけ出す)`);
  delete line.crowd;
  if (sp.secret) { line.n = '？？？'; delete line.w; }
  if (face && face !== '—' && face !== '-') { if (sp.w === 'watson' ? WATSON_FACES.includes(face) : (EXPRESSIONS.includes(face) || (face === 'sleep' && SLEEP_FACE_WHO.includes(sp.w)))) line.e = face; else note(where, `知らない表情「${face}」`); }
  const bgmM = memo && memo.match(/曲[:：]\s*([^\s)）]+)/);
  if (bgmM) { const mk = Object.keys(BGM_MARKS).find((k) => bgmM[1].startsWith(k)); line.bgm = bgmM[1].includes('★') ? 'melo_kiss_mystery' : mk ? BGM_MARKS[mk] : bgmM[1]; }
  const memo2 = memo ? memo.replace(/[(（]?曲[:：][^)）]*[)）]?/, '').replace(/^\s*(あつ派|ソラシド派|[0-9〜]+問[^)）]*のとき|7問とも一発のとき)\s*/, '').trim() : '';
  if (memo2 && !sp.secret && !/声の主/.test(memo2)) line.note = memo2;
  return line;
};
// 返しの行(Q2a-x1 など)。頭の(…のとき)は外し、(もう一度選ぶ)(→…へ)は読み取って外す
const parseReply = (q, cells, where) => {
  const idCell = stripMd(cells[0]);
  // 条件つきの返し(`Q2a-ok[f_DET=1]`・主役の探偵の言い方・r1126-115 追記19)は、条件を外した名前で同じ返しの組へ入れる(条件は行の c)
  let key = idCell.replace(/\[[^\]]*\]$/, '').slice(q.id.length + 1);
  const multi = key.match(/^([^-]+)-\d+$/); // 2行目からの返し(Q7a-dora-2 → dora)
  if (multi) key = multi[1];
  const raw = stripMd(cells[3]);
  let s = raw; let pickedNear = [];
  const lead = s.match(/^[(（]([^)）]*)[)）]\s*/);
  if (lead) { pickedNear = [...lead[1].matchAll(/「([^」]+)」/g)].map((m) => m[1]); s = s.slice(lead[0].length); }
  const t = takeTo(s); s = t.text.replace(/[(（]もう一度[^)）]*[)）]\s*$/, '').trim();
  const row = parseRow([cells[0], cells[1], cells[2], s], where);
  if (!row) return;
  if (t.to) row.to = t.to;
  if (PERSON_KEYS[key]) key = PERSON_KEYS[key];
  if (key === 'near' && pickedNear.length) q.near = [...new Set([...(q.near || []), ...pickedNear])];
  (q.replies[key] = q.replies[key] || []).push(row);
};

// ---- 台本全体 ----
const parseScript = (md, srcName) => {
  const lines = md.split(/\r?\n/);
  const chapters = []; const scenes = [];
  let chapter = null; let scene = null; let lastQ = null; let seq = 0; let started = false;
  const seenRowIds = new Set();
  for (const line of lines) {
    if (/^# 旧案/.test(line)) break;
    const h = line.match(/^##\s+(.*)$/);
    if (h) {
      const t = h[1].trim();
      if (/みんなで進む話|レイド/.test(t)) { chapter = null; continue; }
      // 過去編 ～12年前の聖夜～(真グッドのあとに開く章。章ID C12・r1126-046)
      if (started && /^過去編/.test(t)) {
        chapter = { id: 'C12', no: 12, label: '過去編', disp: '過去編', title: ((t.match(/[～〜]\s*([^～〜]+?)\s*[～〜]/) || [])[1] || '').trim(), past: true };
        chapters.push(chapter); scene = null; lastQ = null; seq = 0;
        continue;
      }
      const cm = t.replace(/^後半\s*/, '').replace(/^(強制バッド|名指しエンド|おまけ|迷宮入り|真相のその先|もしも|視点の編).*$/, 'エンディング').match(/^(序章|終章|第\s*(\d+)\s*章|エンディング|カーテンコール)\s*(?:[～〜]\s*([^～〜]+?)\s*[～〜])?/);
      if (cm) {
        started = true;
        const no = cm[2] ? Number(cm[2]) : CHAPTER_NO[cm[1]];
        const KAN = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
        if (cm[1] === 'カーテンコール') { chapter = { id: 'END', no: 99, label: 'エンディング', disp: 'カーテンコール', title: '', endingNames: {} }; }
        else if (cm[1] === 'エンディング') { chapter = { id: 'END', no: 99, label: 'エンディング', disp: 'エンディング', title: '', endingNames: {} }; }
        else chapter = { id: `C${no}`, no, label: cm[1].replace(/\s+/g, ''), disp: cm[2] ? `第${KAN[no] || no}章` : cm[1], title: (cm[3] || '').trim(), fresh: true };
        chapters.push(chapter);
        scene = null; lastQ = null; seq = 0;
      } else if (started && /^外側/.test(t)) {
        // 外側(ゲームの外・助手たち本人)の場面の見出し。章の札は出さない(章ID OUT)
        chapter = { id: 'OUT', no: 98, label: '外側', disp: '', title: ((t.match(/[～〜]\s*([^～〜]+?)\s*[～〜]/) || [])[1] || '').trim(), outside: true };
        chapters.push(chapter); scene = null; lastQ = null; seq = 0;
      } else chapter = null;
      continue;
    }
    const eh = line.match(/^###\s+(END-[A-Z]+\d*)\s+(.*)$/) || line.match(/^###\s+C\d+-[A-Z]+\s*→\s*(END-X\d+)\s*(.*)$/);
    if (eh && chapter && chapter.endingNames) { chapter.endingNames[eh[1]] = `${/^END-X/.test(eh[1]) ? '強制バッド' : ''}${eh[2].replace(/[(（][^)）]*[)）]\s*$/, '').trim()}`; continue; }
    if (!started || !chapter || !/^\|/.test(line)) continue;
    const cells = line.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim());
    if (cells.length < 4 || /^-+$/.test(cells[0].replace(/\s/g, '')) || cells[0] === '番号') continue;
    if (!stripMd(cells[0])) {
      // 見出しの行(番号が空)。「戦う」の見出しはノベルでは使わない
      if (/^\*\*戦う\*\*$/.test(cells[1])) continue;
      seq += 1;
      // 見出しの章番号と場面IDがちがう章(後半 第8章 = C10)は、場面IDのほうに合わせる
      const sid = stripMd(cells[1]).match(/^C(\d+)-/);
      if (sid && chapter.fresh && chapter.id !== `C${sid[1]}` && chapter.id !== 'END') { chapter.id = `C${sid[1]}`; chapter.no = Number(sid[1]); }
      chapter.fresh = false;
      scene = parseSceneHead(cells, chapter, seq);
      if (scenes.some((s) => s.id === scene.id)) note(scene.id, '場面IDが2回ある');
      scenes.push(scene); lastQ = null;
      continue;
    }
    if (!scene) { seq += 1; scene = { id: `${chapter.id}-${seq}`, chapter: chapter.id, title: '', cond: null, bgm: null, bg: null, next: null, rows: [] }; scenes.push(scene); }
    const idCell = stripMd(cells[0]);
    const where = `${scene.id} ${idCell}`;
    if (lastQ && idCell.startsWith(`${lastQ.id}-`)) { parseReply(lastQ, cells, where); continue; }
    const row = parseRow(cells, where);
    if (!row) continue;
    let uid = `${scene.id}:${row.id}`; let n = 2;
    while (seenRowIds.has(uid)) { uid = `${scene.id}:${row.id}#${n}`; n += 1; }
    seenRowIds.add(uid); row.k = uid;
    scene.rows.push(row);
    lastQ = row.t === 'q' ? row : null;
  }
    // カーテンコールをエンディングにつなぐ。行のあと(END-G の G-9 のあと)なら、エンディングの場面をそこで分け、カーテンコールの「次」(G-10)を分けたうしろの場面にする
  scenes.filter((sc) => sc.after).forEach((cc) => {
    const end = scenes.find((x) => x.id === cc.after.scene);
    if (!end) { note(cc.id, `差しこむ先「${cc.after.scene}」が無い`); return; }
    if (cc.after.row) {
      const at = end.rows.findIndex((r) => r.id.replace(/\[.*$/, '') === cc.after.row);
      if (at < 0) { note(cc.id, `差しこむ行「${cc.after.row}」が ${end.id} に無い`); return; }
      const tail = { ...end, id: `${end.id}-2`, rows: end.rows.slice(at + 1), next: end.next };
      delete tail.ending;
      tail.rows.forEach((r) => { if (r.k) r.k = r.k.replace(`${end.id}:`, `${tail.id}:`); });
      end.rows = end.rows.slice(0, at + 1);
      end.next = cc.id;
      // うしろの行(G-10〜)が、カーテンコールの表の続きに書いてあるときは、カーテンコールの中で分ける
      const inCc = cc.next ? cc.rows.findIndex((r) => r.id.replace(/\[.*$/, '') === cc.next) : -1;
      if (inCc >= 0) {
        tail.rows = [...cc.rows.slice(inCc), ...tail.rows];
        tail.rows.forEach((r) => { if (r.k) r.k = r.k.replace(`${cc.id}:`, `${tail.id}:`); });
        cc.rows = cc.rows.slice(0, inCc);
      }
      if (!cc.next || inCc >= 0 || tail.rows.some((r) => r.id.replace(/\[.*$/, '') === cc.next)) cc.next = tail.id;
      scenes.splice(scenes.indexOf(end) + 1, 0, tail);
    } else if (!end.next || !scenes.some((x) => x.id === end.next)) end.next = cc.id;
    delete cc.after;
  });
  // エンディングのすぐうしろに置いた場面(外側の OUT-G など・「次」の無いエンディング)は、そのエンディングの続き
  scenes.forEach((sc, i) => {
    const nx = scenes[i + 1];
    const nextIsRow = sc.next && scenes.some((x) => x.rows.some((r) => r.id.replace(/\[.*$/, '') === sc.next));
    if (sc.ending && !nextIsRow && (!sc.next || !scenes.some((x) => x.id === sc.next)) && nx && !nx.ending && nx.chapter === sc.chapter && !nx.after && !/-X$/.test(nx.id) && (!sc.stopHere || nx.outside)) sc.next = nx.id;
  });
  scenes.forEach((sc) => { delete sc.stopHere; });
  const seenCh = new Set();
  const chs = chapters.filter((c) => scenes.some((s) => s.chapter === c.id) && !seenCh.has(c.id) && seenCh.add(c.id));
  const ruby = parseRuby(md);
  return { v: 1, src: srcName, chapters: chs.map(({ id, no, label, disp, title, outside, past }) => ({ id, no, label, disp, title, ...(outside ? { outside: true } : {}), ...(past ? { past: true } : {}) })), ...(ruby.length ? { ruby } : {}), scenes };
};

// ---- ふりがなの表(「### ふりがな」の見出しの下の「| 字 | 読み |」・r1126-117) ----
const parseRuby = (md) => {
  const out = []; let on = false;
  for (const line of md.split(/\r?\n/)) {
    if (/^# 旧案/.test(line)) break;
    if (/^#{2,4}\s/.test(line)) { on = /^#{2,4}\s+ふりがな/.test(line); continue; }
    if (!on) continue;
    const m = line.match(/^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*$/);
    if (!m || /^-+$/.test(m[1]) || m[1] === '字') continue;
    const b = stripMd(m[1]), r = stripMd(m[2]);
    if (!/^[ぁ-ゖー]+$/.test(r)) { note('ふりがな', `「${b}」の読み「${r}」はひらがなで書く`); continue; }
    if (!out.some((x) => x.b === b)) out.push({ b, r });
  }
  return out;
};

// ---- 見直し(行き先・答え・エンディング) ----
const lint = (data) => {
  const sceneIds = new Set(data.scenes.map((s) => s.id));
  const rowIds = new Set(); const clueNames = new Set();
  data.scenes.forEach((s) => s.rows.forEach((r) => {
    rowIds.add(r.id.replace(/\[.*$/, ''));
    if (r.t === 'clue') clueNames.add(r.clue);
    if (r.t === 'q') Object.values(r.replies).forEach((list) => list.forEach((x) => { if (x.t === 'clue') clueNames.add(x.clue); }));
  }));
  const base = (id) => id.replace(/^(C\d+-(?:\d+|[A-Z]+\d*))[a-z]$/, '$1'); // C11-Nm も C11-N の仲間(r1126-115 M7)
  const okTo = (to) => to === 'END' || sceneIds.has(to) || rowIds.has(to) || data.scenes.some((s) => base(s.id) === to);
  // 主役の探偵(f_DET・r1126-115 追記19): 助手の版の場面は「次」を必ず書く(台本のうしろにあるので、並びの順では進めない)。
  //   条件つきの返しは、条件の無い返しと同じ行き先にする(行き先が切れると、本編の続きへ進めない)
  const usesDet = (c) => !!(c && c.any && c.any.some((g) => g && g.all && g.all.some((a) => a && a.k === 'f_DET')));
  data.scenes.forEach((s) => {
    if (usesDet(s.cond) && !s.jumpOnly && !s.next && !s.ending) note(s.id, '主役の探偵の版の場面に「次」が無い');
    s.rows.forEach((r) => {
      if (r.t !== 'q') return;
      Object.keys(r.replies).forEach((key) => {
        const list = r.replies[key]; const alt = list.filter((x) => x.c); const plain = list.filter((x) => !x.c);
        if (!alt.length || !plain.length) return;
        const toOf = (l) => { for (let i = l.length - 1; i >= 0; i -= 1) if (l[i].to) return l[i].to; return null; };
        const conds = [...new Set(alt.map((x) => JSON.stringify(x.c)))];
        conds.forEach((c) => { const set = alt.filter((x) => JSON.stringify(x.c) === c); if (toOf(set) !== toOf(plain)) note(r.id, `条件つきの返し(${key})の行き先「${toOf(set) || 'なし'}」が、条件の無い返しの「${toOf(plain) || 'なし'}」と違う`); });
      });
    });
  });
  data.scenes.forEach((s) => {
    if (s.next && !okTo(s.next)) note(s.id, `次「${s.next}」が台本に無い`);
    s.rows.forEach((r) => {
      if (r.t !== 'q') return;
      if (r.kind === 'present') {
        (r.answer || []).forEach((a) => { if (!clueNames.has(a)) note(r.id, `正解の手がかり「${a}」が手がかりの行に無い`); });
        (r.near || []).forEach((a) => { if (!clueNames.has(a)) note(r.id, `近い手がかり「${a}」が手がかりの行に無い`); });
        (r.narrow || []).forEach((a) => { if (!clueNames.has(a)) note(r.id, `候補の手がかり「${a}」が手がかりの行に無い`); });
        if (r.narrow && !(r.answer || []).every((a) => r.narrow.includes(a))) note(r.id, '候補に正解の手がかりが入っていない');
        if (r.pass && r.once) note(r.id, '「まちがえても進む」は、やり直しのない推理には付けない');
        if (!r.replies.ok && !r.once) note(r.id, '正解の返し(-ok)が無い');
        if (!r.replies.x1 && !r.once) note(r.id, 'まちがいの返し(-x1)が無い');
      }
      Object.values(r.replies).forEach((list) => list.forEach((x) => { if (x.to && !okTo(x.to)) note(r.id, `行き先「${x.to}」が台本に無い`); }));
      (r.options || []).forEach((o) => { if (o.to && !okTo(o.to)) note(r.id, `行き先「${o.to}」が台本に無い`); });
      Object.entries(r.route || {}).forEach(([k, to]) => { if (!okTo(to)) note(r.id, `行き先「${k} → ${to}」が台本に無い`); });
      if (r.once && !(r.route || {})['*'] && r.kind === 'person') note(r.id, 'やり直しのない推理に「ほかの人 →」の行き先が無い');
    });
  });
  if (!data.scenes.some((s) => s.ending)) note('全体', 'エンディング(END-)の場面が無い');
  // 遺された影(r1126-115 追記34): 亡くなっているのが見つかる行(〔遺体〕・(演出:倒れた影))には〔死:〕の印を付ける。
  //   付け忘れると図鑑に載らないので、ここで知らせる(同じ場面で同じ人の2行目からの影は、1行目に付いていればよい)
  data.scenes.forEach((s) => {
    const marked = new Set();
    s.rows.forEach((r) => {
      if (r.t !== 'band') return;
      if (r.death) marked.add(r.body || r.death.w || r.death.n);
      const dead = r.body || (Array.isArray(r.fx) && r.fx.includes('fallen') ? 'fallen' : '');
      if (!dead || r.death || marked.has(dead) || (dead === 'fallen' && marked.size) || (/^(lead|partner)$/.test(dead) && [...marked].some((m) => /^(lead|partner|atsu|sorashido)$/.test(m)))) return;
      if (['atsu', 'sorashido'].includes(dead) && (marked.has('lead') || marked.has('partner'))) return;
      note(r.id, '亡くなっているのが見つかる行に〔死:人｜場所｜様子〕が無い(遺された影に載らない)');
      marked.add(dead);
    });
  });
};

const render = (data) => {
  // 事件簿の記録・再開などが初めて場面を読むまで、大きな配列を作らない。
  // 台本と本体を同じ版に保ち、通信が切れても同期で読めるよう、本文は JSON で同梱する。
  const { scenes, ...header } = data;
  // 外側を一重引用符にして、JSON 内の二重引用符すべてに \\ を足さずに済ませる。
  const body = JSON.stringify(scenes).replace(/['\\]/g, '\\$&');
  return `// ===== クリスマスのミステリーノベルの台本データ(生成物・手で直さない) =====
// 直すのは台本 ${data.src}。作り直し: node tools/novel/xmas-novel-build.js(書き方は docs/progress/xmas-novel/FORMAT.md)
// 形: { v, src, chapters:[{id,no,label,title}], ruby?:[{b:字,r:読み}], scenes:[{id,chapter,title,cond,bgm,bg,next,ending?,rows:[行]}] }。行の t は line/band/clue/panel/flag/q
const XMAS_NOVEL_SCRIPT = ${JSON.stringify(header).slice(0, -1)},
  get scenes() {
    const value = JSON.parse('${body}');
    Object.defineProperty(this, 'scenes', { value, writable: true, enumerable: true, configurable: true });
    return value;
  }
};
`;
};

const ARCS = path.join(ROOT, 'docs/progress/event-xmas-2026/arcs');
const readArcs = () => (fs.existsSync(ARCS) ? fs.readdirSync(ARCS).filter((f) => /\.md$/.test(f) && f !== 'README.md').sort().map((f) => `\n\n${fs.readFileSync(path.join(ARCS, f), 'utf8')}`).join('') : '');

// 編の台本の「選択肢を足す: A1b / ③…[bm_red=1](→RW-1 へ)」の行は、本編のその選択の行の末尾へ選択肢を足す(行の数は変わらない・続きの場所はずれない)
const withArcs = (md) => {
  let arcs = readArcs();
  const adds = [];
  arcs = arcs.replace(/^選択肢を足す\s*[:：]\s*([A-Z](?:[A-Z]{1,3})?\d+[a-z]*)\s*\/\s*(.+)$/gm, (_, q, opt) => { adds.push([q, opt.trim()]); return ''; });
  // 「選択を足す: C1-1 / | A1z[end_G=1] | 選択 | | … |」… 選択の無い場面の最後へ、新しい選択の行を1行足す(場面の途中には入れない・続きの場所はずれない)
  const rows = [];
  arcs = arcs.replace(/^選択を足す\s*[:：]\s*((?:C\d+|[A-Z]{2,}\d*)-[0-9A-Za-z]+)\s*\/\s*(\|.+\|)\s*$/gm, (_, sc, row) => { rows.push([sc, row.trim()]); return ''; });
  // 「返しを足す: Q2a / | Q2a-ok[f_DET=1] | みゅあ | normal | 「…」(→C2-5 へ) |」… 本編の問いに、条件つきの返しを1行足す(r1126-115 追記19)。
  //   返しは場面の行に数えないので、続きの場所はずれない。条件が合う時は、同じ組(ok・x1・near…)の条件の無い返しの代わりに出る
  const reps = [];
  arcs = arcs.replace(/^返しを足す\s*[:：]\s*([AQ]\d+[a-z]*)\s*\/\s*(\|.+\|)\s*$/gm, (_, q, row) => { reps.push([q, row.trim()]); return ''; });
  reps.forEach(([q, row]) => {
    const lines = md.split('\n');
    const h = lines.findIndex((l) => new RegExp(`^\\| ${q}(?:\\[[^\\]]*\\])? \\| 選択 \\|`).test(l));
    if (h < 0) { note(q, `返しを足す先の問いの行が無い(${row.slice(0, 24)}…)`); return; }
    if (!row.startsWith(`| ${q}-`)) { note(q, `返しを足すの行の番号は「${q}-」で始める(${row.slice(0, 24)}…)`); return; }
    let end = h;
    while (end + 1 < lines.length && lines[end + 1].startsWith(`| ${q}-`)) end += 1;
    lines.splice(end + 1, 0, row);
    md = lines.join('\n');
  });
  rows.forEach(([sc, row]) => {
    const lines = md.split('\n');
    const h = lines.findIndex((l) => /^\|\s*\|\s*\*\*/.test(l) && l.includes(`**${sc} `));
    if (h < 0) { note(sc, `選択を足す先の場面が無い(${row.slice(0, 20)}…)`); return; }
    let end = h;
    while (end + 1 < lines.length && /^\|/.test(lines[end + 1]) && !/^\|\s*\|\s*\*\*/.test(lines[end + 1])) end += 1;
    lines.splice(end + 1, 0, row);
    md = lines.join('\n');
  });
  adds.forEach(([q, opt]) => {
    const re = new RegExp(`^(\\| ${q}(?:\\[[^\\]]*\\])? \\| 選択 \\|.*?)\\s*\\|\\s*$`, 'm');
    if (!re.test(md)) { note(q, `選択肢を足す先の選択の行が無い(${opt.slice(0, 20)}…)`); return; }
    md = md.replace(re, (_, body) => `${body} / ${opt} |`);
  });
  // 本番の台本は「# 旧案」から先を読まないので、その手前へ入れる
  const cut = md.search(/^# 旧案/m);
  return cut >= 0 ? `${md.slice(0, cut)}${arcs}\n\n${md.slice(cut)}` : md + arcs;
};

const main = () => {
  const args = process.argv.slice(2);
  const fromIdx = args.indexOf('--from');
  let src = fromIdx >= 0 ? path.resolve(args[fromIdx + 1]) : args.includes('--sample') ? SAMPLE : REAL;
  let md = fs.readFileSync(src, 'utf8');
  // もしもの話・助手の視点の編(r1126-115)は、編ごとに別の台本 docs/progress/event-xmas-2026/arcs/*.md に書く(並行で書いてもぶつからない)。本番の台本のうしろへつなぐ
  if (src === REAL) md = withArcs(md);
  let data = parseScript(md, path.relative(ROOT, src));
  if (src === REAL && !data.scenes.some((s) => /^C[1-9]/.test(s.id) || s.ending)) {
    console.log('本番の台本には、まだ第1章からの本文が無い → 仮の台本から作る');
    warn.length = 0; src = SAMPLE; md = fs.readFileSync(src, 'utf8');
    data = parseScript(md, path.relative(ROOT, src));
  }
  lint(data);
  { // 間と無音の札は1章3か所まで(多いと効かない・r1126-115 追記26 C1)
    const per = {};
    //   結末の場面が全部入る END と、強制バッドへ入る別れ道の場面(番号の末尾が -X・-X18 など)は、場面(1つの結末の話)ごとに数える
//   (r1130 死の場面の最期の視点。どれも本編の章とは別に読む1本の短い話なので)
    data.scenes.forEach((sc) => sc.rows.forEach((r) => { const key = sc.chapter === 'END' || /-X\d*$/.test(sc.id) ? `${sc.chapter}:${sc.id}` : sc.chapter; if (r.hush || r.wait || r.pace) (per[key] = per[key] || []).push(r.k); }));
    // あつ派/ソラシド派の行(番号の末尾 a / s)はどちらか片方しか出ないので、対で1か所と数える
    const one = (ks) => new Set(ks.map((k) => k.replace(/(\d)[as]$/, '$1'))).size;
    Object.entries(per).forEach(([ch, ks]) => { if (one(ks) > 3) note(ch, `間と無音の札が${one(ks)}か所(1章3か所まで): ${ks.join(' ')}`); });
  }
  { // 結末の名前・種類の札が空だと「綴じた結末」の題が「」になる(r1126-115 追記32 のあと・社長「このエンドよくわかんなかった」)
    // 見出しを「**END-◯◯ 種類「名前」**」か、エンディングの章の「### END-◯◯ 種類「名前」」で書く
    const bare = data.scenes.filter((sc) => sc.ending && (!sc.ending.label || !sc.ending.name)).map((sc) => sc.ending.id);
    if (bare.length) { console.log(`NG: 結末の名前か種類の札が空 ${bare.length} 件: ${bare.join(' ')}(見出しを「**END-◯◯ 種類「名前」**」に)`); process.exit(1); }
  }
  { // 本文の帯の題は作中のゲームの題「十三番目の鐘」にそろえる。イベントの名前「聖夜の名探偵」はイベントページ・告知だけ(社長の選択)
    const ng = [];
    data.scenes.forEach((sc) => sc.rows.forEach((r) => { if (r.t === 'band' && /聖夜の名探偵/.test(r.x || '')) ng.push(r.k || sc.id); }));
    if (ng.length) { console.log(`NG: 帯に「聖夜の名探偵」が ${ng.length} 件: ${ng.slice(0, 12).join(' ')}(帯の題は作中のゲームの題「十三番目の鐘」に)`); process.exit(1); }
  }
  { // 背景の指定が崩れていないか(背景の洗い直し)。崩れた指定は無地や違う絵になる
    //  括弧の閉じ忘れ・` の残り・英字の絵の名前のうしろの余計な字・絵の無い名前・XMAS_NOVEL_BG のどれにも当たらない名前は NG
    const scr = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-screen-xmas-novel.jsx'), 'utf8');
    const a = scr.indexOf('const XMAS_NOVEL_BG_IMG'); const b = scr.indexOf('//  1つの場面の途中で背景');
    let bgOf = null;
    try { bgOf = new Function(`${scr.slice(a, b)}; return { xmasNovelBgOf, XMAS_NOVEL_BG_DEFAULT };`)(); } catch (e) { bgOf = null; }
    if (a < 0 || b < 0 || !bgOf) { console.log('NG: 背景の表(XMAS_NOVEL_BG)を 79-screen-xmas-novel.jsx から読めない(見張りを直す)'); process.exit(1); }
    const bal = (s) => (s.match(/[(（]/g) || []).length - (s.match(/[)）]/g) || []).length;
    const bad = [];
    const why = (bg) => {
      if (bal(bg) !== 0) return '括弧の閉じが合わない';
      if (/[`*]/.test(bg)) return '` や * が残っている';
      const raw = bg.match(/^([a-z][a-z0-9_]*)(.*)$/);
      if (raw) {
        if (raw[2] && !/^[(（].*[)）]$/.test(raw[2])) return '絵の名前のうしろに余計な字';
        if (!fs.existsSync(path.join(ROOT, 'monster-hero/images/story-bg', `${raw[1]}.jpg`))) return `絵 images/story-bg/${raw[1]}.jpg が無い`;
        return '';
      }
      if (/ゲーム機をかこむ/.test(bg)) return '';
      if (bgOf.xmasNovelBgOf(bg) === bgOf.XMAS_NOVEL_BG_DEFAULT) return 'XMAS_NOVEL_BG のどの名前にも当たらない(無地になる)';
      return '';
    };
    data.scenes.forEach((sc) => { if (!sc.bg) return; const w = why(sc.bg); if (w) bad.push(`${sc.id}「${sc.bg}」${w}`); });
    if (bad.length) { console.log(`NG: 背景の指定が崩れている ${bad.length} 件:`); bad.slice(0, 20).forEach((x) => console.log(`  - ${x}`)); process.exit(1); }
  }
  const out = render(data);
  const rows = data.scenes.reduce((n, s) => n + s.rows.length, 0);
  const qs = data.scenes.reduce((n, s) => n + s.rows.filter((r) => r.t === 'q').length, 0);
  const clues = new Set(); data.scenes.forEach((s) => s.rows.forEach((r) => { if (r.t === 'clue') clues.add(r.clue); }));
  console.log(`台本: ${path.relative(ROOT, src)} → 章 ${data.chapters.length} / 場面 ${data.scenes.length} / 行 ${rows} / 選択 ${qs} / 手がかり ${clues.size} / エンディング ${data.scenes.filter((s) => s.ending).length}`);
  if (warn.length) { console.log(`注意 ${warn.length} 件:`); warn.slice(0, 40).forEach((w) => console.log(`  - ${w}`)); }
  if (args.includes('--check')) {
    const now = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    if (now !== out) { console.log('NG: 生成物が台本と違う → node tools/novel/xmas-novel-build.js で作り直す'); process.exit(1); }
    console.log('OK: 生成物は台本と同じ');
    return;
  }
  fs.writeFileSync(OUT, out);
  console.log(`書いた: ${path.relative(ROOT, OUT)}(${Math.round(out.length / 1024)}KB)`);
};

if (require.main === module) main();
module.exports = { parseScript, lint, render };

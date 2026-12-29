// ============================================================
// ビートクエストの「何で当たったか」が分かる当たりの音(社長 12/25「当たったときの音が演出とあってない」「当たったときのカーンみたいのってみんなおなじ？」→ 見本6技で OK・全部の技へ)
//   種類ごとの音(se-bq-h-)を、絵が当たる時刻(舞台の multi。振り付けの marks は変えない)へ1発ずつ前に出して鳴らす。技の元の当たりの音は under だけ後ろへ。守れた合図(se-bq-g-)は、受けた物で音色を変えて、その後ろに小さく
//   前は、敵の技を守れた時にサクセスの表が守りの音だけを鳴らし、技の当たりの音(雷・岩・歌)が1つも鳴っていなかった
//   この表に無い技(体験版に出ない技)は、前の鳴り方のまま
//   音の作り方・出どころ: tools/art-sources/battle-se/beatquest-hit.py・beatquest/hit-sources.json / 全技の一覧と似具合・音割れ: node tools/mode/beat-quest-hit-se-check.js
// ============================================================
const BEAT_QUEST_HIT_SE = Object.freeze({
  // master を足す前の dB。big = いちばん強い1発(重さ 1〜4 の順) / small = ほかの1発 / side = 一緒に鳴らす2つ目の種類 / guard = [大きさ, 当たりからの ms]
  big: [0, -0.7, -1.5, -0.7, 0], small: -5.2, side: -3, under: -9, guard: [0, 45],
  // 種類 → [守りの音, 土台の低い音のずらし(dB), 続けて当たる時の1発ごとの高さ, (あれば)続けて当たる1発の [足す dB, 1発ごとに足す dB]]
  kind: { bolt: ['bolt', -4, [1, 1.08, 0.94]], fire: ['fire', -3, [1, 1.1, 0.93]], ice: ['song', -5, [1, 1.09, 0.95, 1.16]], beam: ['bolt', -5, [1, 1.08, 1.16, 1.24]], rock: ['rock', -3, [1, 0.93, 1.05]], cut: ['cut', -6, [1, 1.1, 0.93]], stab: ['cut', -6, [1, 1.12, 0.92, 1.05]], fist: ['body', -2, [1, 1.06, 0.95]], kick: ['body', -3, [1, 1.07, 0.94]], slap: ['body', -5, [1, 1.07, 0.95, 1.12]], body: ['body', -2, [1, 0.94, 1.06]], bite: ['cut', -4, [1, 0.94, 0.89]], lick: ['body', -7, [1, 1.1, 1.2]], soft: ['body', -4, [1, 1.08, 0.94]], spit: ['body', -6, [1, 1.1, 0.93]], mochi: ['body', -4, [1, 1.12, 0.94]], song: ['song', -8, [1, 1.122, 1.26, 1.498]], discord: ['song', -7, [1, 1.122, 0.944, 1.26]], drum: ['rock', -3, [1, 1.12, 1, 1.12, 1.26]], dark: ['rock', -4, [1, 0.94, 0.89]], heart: ['song', -7, [1, 1.122, 1.26]], mind: ['song', -6, [1, 1.12, 0.9]], petal: ['song', -7, [1, 1.12, 0.92]], gas: ['body', -5, [1, 0.92, 1.08]], wind: ['body', -4, [1, 1.1, 0.92]], bang: ['rock', -2, [1, 0.92, 1.08]], coin: ['song', -7, [1, 1.122, 1.26]], piko: ['body', -6, [1, 1.122, 1.26]], root: ['rock', -4, [1, 1.08, 0.94]],
    // 動きを作り直したボスの技だけ: 掌打 / rai = 超雷撃 / keri = 横綱回し蹴り / tatsu = 竜巻アタック / hou = 草原の超モッチ砲(最後の爆発は houb) / kuru = 親分ローリンモッチ / もちっとつぶれて弾む(いつもの大きさ・1.8倍)/ 転がって当たる。oti(空から落ちて押しつぶす)は、最後の1発にだけ使う
    palm: ['rock', 0, [1]], puni: ['body', -4, [1, 1.06]], dosu: ['body', -1, [1, 0.92]], goro: ['body', -5, [1, 1.08, 1.16]], rai: ['bolt', -1, [1]], keri: ['body', -2, [1, 1.07, 1.14, 1.22], [1, 1.2]], tatsu: ['rock', -1, [1, 1.06, 1.12], [1.5, 1]], hou: ['fire', -3, [1, 1.08, 1.16], [1.5, 1]], houb: ['fire', -1, [1]], kuru: ['body', -5, [1]], oti: ['body', -1, [1]] },
  solo: ['palm', 'oti', 'houb', 'kuru'], // -l の1つだけの種類
  // 当たる前の音も持つ種類 [音, 長さ ms, dB, 終わる時刻(当たり = 0。無ければ、振り付けの marks.still = 当たる直前に止まる所)]。そこから当たりまでは音を出さない
  ahead: { palm: ['h-palm-in', 1270, 0], rai: ['h-rai-in', 1070, 0, -90], keri: ['h-shiko-in', 920, 0, -60], tatsu: ['h-tatsu-in', 1360, 0, -20], hou: ['h-hou-in', 1130, 0, -60] },
  // 種族 → 「技の名前:種類/重さ」。種類の書き方: a+b = a と一緒に b も / a>b = 最後の1発だけ b / @0 = いちばん強いのは何番目の当たりか(0から。無ければ最後) / x4 = 前から4つの当たりだけ / ~0.9 = 高さ / ^slam = 最後の1発は、数字の時刻ではなく、振り付けの marks のこの名前の時刻(絵が当たる所)で鳴らす。名前の時刻が並び(3つなど)なら、当たりの全部をその時刻に替える
  //   技の名前の後ろの #boss = ボスだけの振り付け(bq:技の名前)がある時の行(味方の同じ名前の技と分ける)/ #dagger = その武器を手に持って出す時だけの行(武器で当たる回数が変わる技)
  //   ボスの技の名前から、元の技の名前が分からない物(親分超ローリン・帳面ハンマーなど)は、ボスの技の名前で書く
  //   重さは技の威力の順(〜12 / 〜24 / 〜38 / 39〜)。同じ種族で種類が重なる技は、2つ目の種類と高さで変える
  of: Object.freeze({
    Mocchi: 'もんた:slap/1 ローリンモッチ:mochi/1~1.12 もちき:lick+mochi/2~1.06 ぺろりん:lick/1 ガッチョ:slap+mochi/2~1.08 モッチ砲:beam/2@0~1.1 さくら吹雪:petal/1 ガッチャー:slap+fist/2~0.95 もっちゃん:mochi/2 超ローリンモッチ:body+kick/2@3x4~1.1 超ガッチョ:slap+rock/3~0.9 大モッチ砲:beam+wind/3@0 枝垂ざくら:root>petal/3 もっさま:mochi>rock/3~1.1 もっさまん:mochi+bang>rock/4@0~0.84 宵闇ざくら:petal>dark/4 超モッチ砲:beam+bang/4@0~0.88 もっさん:mochi+bang/4@0~0.82 草原もっちゃん:puni/2 大あばれもっさま:dosu/4 親分超ローリン:goro>oti/4@3^slam 親分ローリンモッチ:kuru/2 草原の超モッチ砲:hou>houb/4@0 桜吹雪:petal+wind/2 枝垂れ桜:root>petal/3 超モッチ砲ゴッド:beam+fire/4@0~0.94 超モッチ砲ブルー:beam+ice/4@0 身勝手のモッチ砲_兆:beam+song/4@0~0.92 身勝手のモッチ砲_極:beam+song/4@0~0.84',
    Tiger: 'かみつき:bite/1 ひっかき:cut/1 体当たり:body/2@0 雷撃:bolt/1 ワンツー:fist/2 影撃:dark+cut/1 冷気弾:ice/2~1.08 超雷撃:bolt/3~1.06 コンビネーション:fist>kick/3~0.92 空中回転アタック:cut+kick/3 雷撃コンボ:cut>bolt/3~1.12 ブリザード:ice/3 突き刺し:stab/3 落雷共鳴:bolt+rock/4~0.84 終狼咆哮:dark+bite/3~0.9 ライジングブースト:stab>bolt/3@0 炎撃:fire+fist/2 たいあたり:body/2@0~1.08 突進:body+wind/2@0 氷雷突殺:ice>bolt/3@0 かがやきいき:ice+song/3~1.06 無制限バースト:stab>bolt/4@0~0.94 百雷の乱れ打ち:bolt+drum/4 超雷撃#boss:rai/4 祭りの回転アタック:cut+kick/3 自慢のブースト:stab>bolt/3@0',
    Suezo: 'ツバはき:spit/1 しっぽアタック:soft/1 テレポート:mind+fist/1 テレパシー:mind/1 かみつき:bite/2@0 キッス:heart/2 なめる:lick/1@0 サイコキネシス:mind+rock/2@1~0.86 熱視線:beam>fire/2 ベロビンタ:soft+slap/3~0.9 歌う:song/2 クロノキネシス:beam>mind/2~1.12 ラブインパクト:heart+bang/3@0 食う:bite+lick/3@0~0.9 超熱視線:beam>fire/4@0~0.9 なめキッス:heart+lick/2~0.94 タンはき:spit+lick/2 超食う:bite+rock/3@0~0.82 超歌う:song+bang/3~0.89 瞬間移動熱視線:beam>fire/4@0 不協和音:discord/2 ツバはき#chakram:cut/1@0~1.14^rings かみつき#dagger:cut+stab/2~1.06^cuts',
    Ham: 'ワン・ツー:slap>fist/1~1.1 正拳:fist+wind/1~0.92 飛び蹴り:kick/1~1.14 おなら:gas/1@0 後ろ蹴り:kick+body/2~1.06 バックナックル:soft+slap/2 大砲屁:gas+bang/2@0 横綱ドラゴンパンチ:fire+fist/2@0 横綱回し蹴り:keri/4 丘越え飛び蹴り:kick+rock/3~0.88 暗けい:fist>dark/3 横綱バックナックル:fist/3@0~0.94 瞬撃:fist>cut/3~1.08 ドラゴンキック:kick+fire/4~0.84',
    Plant: '根っこ:root/1 種ガン:stab/1@0 つっつき:stab+root/2@0 ミツ:lick/1 連続根っこ:root>cut/1~1.12 種マシンガン:stab/2~1.1 葉っぱブレード:cut/2 フラワービーム:beam+petal/3@0 連続つっつき:stab+cut/3~0.94 花吹雪:petal/4 蒼花爆散:petal>bang/2 乱れ咲き:petal+cut/3~1.1 コンビネーション:root>fist/3 捕食:bite/3 デスブルーム:dark+petal/4',
    Pixie: 'はり手:slap/1 サンダー:bolt/1 レイ:beam/1 ハイキック:kick/2~1.1 ライトニング:beam>bolt/1 メガレイ:beam/2 なげキッス:heart/1 ヒールレイド:stab+kick/2~0.94 バン:bang/2~1.14 ギガレイ:beam+bolt/2~0.92 投げ飛ばし:wind>body/2 ギガサンダー:bolt/2 ビッグバン:fire+bang/3~0.88 ギガライトニング:bolt+beam/3@0~0.94 ファイトクラウド:fist+slap/3 コズミックバン:mind+bang/3 アストラルレイ:beam+ice/4~0.88',
    Spooky: 'ソウルビーム:beam/1 帳面ハンマー:piko/2 ハトのおとしもの:spit/2 すてきステッキ:stab+piko/1@0 びっくり:mind/1 カード:cut/2~0.93 カード・クラブ:cut+fist/2~0.92 体当たり:body+soft/3~1.1 連続カード:cut/2~1.16 ドクロビーム:dark+beam/2 大パンチ:fist/4 グリンネーション:mind+coin/2 スリーセブン:coin/3 泣きびっくりドクロ:bite+dark/3 コンビネーション:piko+fist/3 大きなおとしもの:rock/4~1.08 RSF:cut>coin/2 運命のコイン:coin/4~0.9 Woフォーチュン:coin+bang/4',
    BqDrum: 'どんどこ連打:drum/2~1.22 大太鼓の一打:drum+rock/3@0~0.82',
    Melody: 'ばちさばき:stab+drum/2 祭りばやし:song+drum/2',
    Zan: '黒弓の一閃:cut+discord/2',
    BqBandMember: '仮面のカノン:discord+dark/2~0.89',
    Kuromy: '闇のカプリース:dark+discord/3 葬送のソナタ:dark+song/4~0.84',
    Golem: 'でこぴん:stab+rock/2 キック:kick+rock/2~1.12 のびーるパンチ:fist+rock/2~1.06 ビンタ:slap/2~1.06 地震:bang+root/2~0.86 大ビンタ:slap+rock/2~0.86 アッパー:fist>rock/3@0~0.9 ハエたたき:soft+slap/2~0.9 合掌:slap+drum/3~0.8 フライングプレス:body+rock/4~0.9 大でこぴん:stab+rock/4~0.84 竜巻アタック:tatsu/4^throw 大ハエタタキ:rock/4 大キック:kick+bang/4~0.88 ぐるぐるアタック:body+bang/4~1.1 掌打:palm/4',
  }),
  // 重ねると山が 1.0 を超える技だけ下げる(0.1dB 単位)。node tools/mode/beat-quest-hit-se-check.js --trim が作る
  trim: Object.freeze({ 'Tiger/終狼咆哮': 4, 'Golem/地震': 5, 'Golem/フライングプレス': 10, 'Golem/大ハエタタキ': 8 }),
});
const BEAT_QUEST_HIT_ROWS = new Map(Object.entries(BEAT_QUEST_HIT_SE.of).flatMap(([sp, s]) => s.trim().split(/\s+/).map((v) => { const [, name, a, b, z, w, top, n, r, at] = /^(.+):([a-z]+)(?:\+([a-z]+))?(?:>([a-z]+))?\/(\d)(?:@(\d+))?(?:x(\d+))?(?:~([\d.]+))?(?:\^([a-z]+))?$/.exec(v); return [`${sp}/${name.replace(/_/g, ' ')}`, { id: `${sp}/${name}`, a, b, z, w: +w, top: top == null ? null : +top, n: n ? +n : 99, r: r ? +r : 1, at }]; })));
// 出ている技の名前(tech)が先。無ければ、借りている振り付けの名前(name)
const beatQuestHitSeOf = (sp, tech, name = '') => BEAT_QUEST_HIT_ROWS.get(`${sp}/${tech}`) || BEAT_QUEST_HIT_ROWS.get(`${sp}/${String(name).replace(/^bq:(?:[A-Za-z]+・)?/, '').replace(/・(?:丸|横|1体)$/, '')}`) || null;
// v = [種族, 振り付けの名前]。絵だけを替えた敵の技(どすこい瞬撃 など)は、名前の元になった技(瞬撃)で引く。振り付けのファイルを読む前でも引ける
const beatQuestHitSeRow = (v, tech, form = v[1] === `bq:${tech}` ? 'boss' : '') => (form && BEAT_QUEST_HIT_ROWS.get(`${v[0]}/${tech}#${form}`)) || beatQuestHitSeOf(v[0], tech, v[1]) || beatQuestHitSeOf(v[0], tech, typeof beatQuestFxBaseTech === 'function' ? beatQuestFxBaseTech(v[0], tech) || '' : '');
const beatQuestHitSeFiles = (w, foe) => (w ? [...new Set([w.a, w.b, w.z].filter(Boolean).flatMap((k) => (BEAT_QUEST_HIT_SE.solo.includes(k) ? [`h-${k}-l`] : [`h-${k}-s`, `h-${k}-l`])).concat((BEAT_QUEST_HIT_SE.ahead[w.a] || []).slice(0, 1), foe ? [`g-${BEAT_QUEST_HIT_SE.kind[w.a][0]}`] : []))].map(beatQuestSeFile) : []);
// 1つの技に要る音。武器の技は、手に持つ時(form)と、武器の表示が切の時の両方
const beatQuestHitSeNeed = (v, tech, foe, form) => [...new Set([undefined, form].flatMap((k, i) => (k || !i ? beatQuestHitSeFiles(beatQuestHitSeRow(v, tech, k), foe) : [])))];
// 最後の1発(時刻の並びなら全部)を、絵が当たる時刻へ(表の ^)。とどめは1発で決める振り付けなので、並びは使わない
const beatQuestHitSeTimes = (q, w, ko) => { const v = w && w.at && (q.marks || {})[w.at]; if (Array.isArray(v)) return ko || !v.length || !v.every(Number.isFinite) ? q : { ...q, multi: v }; return Number.isFinite(v) && (q.multi || []).length ? { ...q, multi: [...q.multi.slice(0, -1), v] } : q; };
// 当たる前の音 [始まり, 音, dB, 終わり]。溜めを短くする設定では、入りきらないので鳴らさない(null。振り付けの音のまま)
const beatQuestHitSeAhead = (q, w) => { const A = BEAT_QUEST_HIT_SE.ahead[w.a], end = q.hit + (A && A[3] != null ? A[3] : (q.marks || {}).still); return A && end - A[1] >= 0 ? [end - A[1], beatQuestSeFile(A[0]), A[2] + BEAT_QUEST_SE.master, end] : null; };
// 1手ぶん。guard = 2 みごとに受けた・1 受けた・0 割れた・null 守りが無い(味方の技)。詰まった連打は、70ms より近い物を間引く
const beatQuestHitSeList = (q, w, guard) => {
  const S = BEAT_QUEST_HIT_SE, [g, , step, up = [0, 0]] = S.kind[w.a], all = (q.multi && q.multi.length ? q.multi : [0]).slice(0, w.n), end = all.length - 1, n = w.top == null ? end : Math.min(w.top, end), key = (j) => j === n || (w.z && j === end), M = BEAT_QUEST_SE.master, L = [], put = (m, k, big, db, r) => L.push([q.hit + m, beatQuestSeFile(`h-${k}-${big || S.solo.includes(k) ? 'l' : 's'}`), db + M, r]); let last = -999, i = 0;
  all.forEach((m, j) => { if (!key(j) && (m - last < 70 || all.some((x, y) => y > j && key(y) && x - m < 70))) return; last = m; const z = w.z && j === end; if (!key(j)) put(m, w.a, false, S.small + up[0] + up[1] * i, step[i % step.length] * w.r); else { put(m, z ? w.z : w.a, w.w > 1, S.big[w.w], w.r); if (w.b && j === n) put(m, w.b, w.w > 2, S.big[w.w] + S.side, 1); } i++; });
  if (guard === 0) L.push([q.hit + 40, 'audio/se-mb-p-glass-break.mp3', -5 + M, 0.9]);
  else if (guard != null) { const top = w.at ? all[end] : all[n]; [...new Set([0, top])].forEach((m) => L.push([q.hit + m + S.guard[1], beatQuestSeFile(`g-${g}`), S.guard[0] + M - (m === top ? 0 : 3), guard === 2 ? 1.12 : 1])); if (guard === 2) L.push([q.hit + S.guard[1], 'audio/se-mb-p-bell.mp3', -8 + M, 1.2]); }
  return L;
};
// 土台の低い音と、振り付けの音(own)を、当たりの音の後ろへ下げる。当たる前の音を持つ種類は、せり上がりと振り付けの前の音をそれに替える
const beatQuestHitSeBack = (q, w, base, own) => { const S = BEAT_QUEST_HIT_SE, hits = (q.multi && q.multi.length ? q.multi : [0]).map((m) => q.hit + m), A = beatQuestHitSeAhead(q, w), on = ([t]) => !A || t >= q.hit; return [...(A ? [[A[0], A[1], A[2], 1]] : []), ...base.filter(on).map(([t, f, db]) => [t, f, /low-\d/.test(f) && t < q.hit + 1000 ? db + S.kind[w.a][1] : db]), ...own.filter(on).map(([t, f, db, r]) => [t, f, hits.some((x) => Math.abs(t - x) <= 45) ? db + S.under : db, r])]; };
const beatQuestBoutSe = (q0, tier, o) => {
  const w = o.row || null, q = beatQuestHitSeTimes(q0, w, o.ko), d = w ? -(BEAT_QUEST_HIT_SE.trim[w.id] || 0) / 10 : beatQuestBoutTrim(o.key) + (o.guard == null ? 0 : beatQuestFoeTrim(o.key)), own = beatQuestFoeOwnSe(q, o.own), base = beatQuestBoutSeList(q, tier, o);
  const h = o.own ? null : MonsucBoutSe.move({ ...q, crit: false, fin: false, big: false, ...(w ? { res: 'hit' } : {}) }, 0, d, w ? BEAT_QUEST_HIT_SE.under : 0);
  const list = w ? [...beatQuestHitSeBack(q, w, base, own), ...beatQuestHitSeList(q, w, o.guard)] : [...base, ...own, ...beatQuestFoeGuardSe(q, o.guard)];
  return { list: list.map(([t, f, db, r]) => [t, f, db + d, r]), stop: () => h && h.stop() };
};
// この戦いの、隊と敵の技の当たりの音を先に読む(戦いを開いた時)。武器ごとの振り付けの音(row.seArm)も、持っている武器の分だけ
// 並べる順 … 次に動く子の技 → 敵の技と守り → ほかの子。遅い回線でも、最初の1手に要る物から届くように(r1226-220)
const beatQuestHitSeLoad = (b, load = (f) => Audio_.preloadSE(f)) => {
  if (typeof beatQuestBoutMoveOf !== 'function') return; const now = beatQuestTurnNow(b), first = now && now.who === 'ally' ? b.members[now.i] : b.foe, order = [...new Set([first, b.foe, ...b.members])], row = (m, t, form) => { const v = t && beatQuestBoutMoveOf(m.sp, t.name, m === b.foe, m.look, t); if (v) beatQuestHitSeNeed(v, t.name, m === b.foe, form).forEach(load); return v; };
  order.forEach((m) => (m.techs || []).forEach((id) => row(m, beatQuestShownTech(b, m, id))));
  b.members.forEach((m) => Object.entries(m.wt || {}).forEach(([id, a]) => { const v = row(m, beatQuestTechById(m.sp, id, m), a && a.form); if (v && v[1].startsWith('bq:')) beatQuestBoutLoad(v).then(() => { const r = msxFxMoveOf(v[0], v[1]), L = r && r.seArm && (r.seArm[a && a.form] || r.seArm.all); (L || []).forEach((x) => load(`audio/se-${x[1]}.mp3`)); }).catch(() => {}); }));
};

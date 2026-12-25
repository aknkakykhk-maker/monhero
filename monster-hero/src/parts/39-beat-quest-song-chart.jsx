// ==================== ビートクエストの技の短い譜面の作り手(r1223-853・854・856・857) ====================
// 台帳: 853「譜面のムズさは一定にして、基本は攻撃も防御も音楽や譜面にランダム性がほしい」/ 854「曲にあわせて譜面が合わないとおかしい」/
//       857「敵の攻撃は…味方側と同じでランク毎にムズさ変わるように」
// ・ノーツは、流れる所の音の出だし(39-beat-quest-song-beats.jsx)の上に置く。左右の動きは音の高さ、長押しは音ののびに合わせる
// ・むずかしさは「拍」でなく「秒」でそろえる: 1秒に叩く回数・同時押し・空中・速い連打・長さの目標を段 D ごとに決め、いくつか作って目標にいちばん近い物を使う。
//   だから、曲の速さや流れる所が違っても忙しさは同じ(見張り: tools/mode/beat-quest-song-chart-check.js)
// ・守る決まり(手の決まり・tools/mode/CLAUDE.md): 同じ時刻は2つまで・同時の2つは左右の手に分ける・同じ側の押し始めは 95ms 以上・
//   長押しとスライドの間はその側に置かない・同じ側で地上⇔空中は 160ms 以上(なるべく 250ms)

// ── 段 D(0〜6・0.5きざみ)。味方も敵も同じ決まり(r1223-857) ──
// 物語・修行(社長 r1223-894「1でエキスパート2でマスターみたいな上がり方」「あとは敵の強さかこっちの強さの差」): 難易度は選ばない。わざのランクで1段ずつ + 隊と推奨 Lv の差
//   D1 EXPERT 並み / D2 MASTER 並み / D3 HELL 並み / D4 HELL の上(止まる等が出る) / D5 さらに上。D0 は HARD 並み
// 今週のボスなど難易度を選ぶ遊び方は前のまま: 選んだ難易度 +(わざのランク − 3)× 0.5
// 章ごとの頭打ち(第1章から順に。並びより先の章は、最後の数字)。第1章は HELL 並みまで = 止まる等は出ない(r1223-385「第1章はそこそこ簡単に勝てるバランスでもいい」)
const BEAT_QUEST_DAN_CAP = Object.freeze([3, 4, 4.5, 5, 5.5, 6]);
// 隊の平均 Lv − 推奨 Lv が、この数より上なら何段動かすか(上から見て、初めに当てはまる行)。決めた理由は docs/progress/beat-quest-dan-894-2026-12-26/README.md
const BEAT_QUEST_DAN_LV = Object.freeze([[10, -1], [5, -0.5], [-2.9, 0], [-Infinity, 0.5]].map(Object.freeze));
const beatQuestDanLvShift = (gap) => { const g = Number(gap); return Number.isFinite(g) ? BEAT_QUEST_DAN_LV.find(([from]) => g >= from)[1] : 0; };
const beatQuestDanCap = (ch) => BEAT_QUEST_DAN_CAP[Math.max(1, Math.min(BEAT_QUEST_DAN_CAP.length, Math.round(Number(ch)) || BEAT_QUEST_DAN_CAP.length)) - 1];
// 戦いから、物語・修行の段の決め手 { gap: 隊の平均 Lv − 推奨 Lv, ch: 章 } を出す。推奨 Lv は、物語は話の番号・修行は選んだ Lv(画面に出ている数字)。物語・修行でなければ null
const beatQuestDanStory = (b) => {
  const run = b && b.run, want = run ? Number(run.trainLv) || Number(run.story) || 0 : 0; if (!run || !(run.story || run.train)) return null;
  const lv = (Array.isArray(b.members) ? b.members : []).map((m) => Number(m && m.lv)).filter((v) => v > 0);
  return { gap: want && lv.length ? lv.reduce((x, y) => x + y, 0) / lv.length - want : 0, ch: Number(run.ch) || 1 };
};
// story … 物語・修行なら上の { gap, ch }(true なら Lv の差なし・頭打ちなし)。今週のボスなどは偽
const beatQuestTechDan = (t, tier = 2, story = null) => {
  const rank = beatQuestTechRank(t); if (!story) return Math.max(1, Math.min(5, Math.round(Number(tier)) || 2)) + (rank - 3) * 0.5;
  // 先に頭打ちにしてから Lv の差で動かす(強いわざでも、育てた分はやさしくなる)。動かした後も頭打ちは越えない
  const cap = beatQuestDanCap(story.ch); return Math.max(0, Math.min(cap, Math.min(cap, rank) + beatQuestDanLvShift(story.gap)));
};
// 防ぐ譜面の長さ(攻める譜面の何倍か)。ランク1〜5でなめらかに
const beatQuestFoeLen = (t) => 0.5 + 0.1 * beatQuestTechRank(t);

// ── 段ごとの目標(D = 0〜6)。モンヒロビートの配信中の譜面の「いちばん忙しい4.9秒」に合わせた(社長 r1223-874・測る道具 tools/mode/beat-quest-dan-compare.js) ──
//   D0 HARD 並み / D1 EXPERT 並み / D2 MASTER 並み / D3 HELL 並み / D4 HELL 並み + 止まる等 / D5 その上・止まる等を多め。今週のボスは、ランク3の技で NORMAL = D1 〜 HELL = D5
//   ev 1秒に叩く回数(同時押しは1回)/ chord そのうち同時押しの割合 / load 速い連打の重さ(下の beatQuestGapLoad の平均)/ air 空中のノーツの割合
//   wide ノーツの幅(半レーンの数・平均)/ sway 左右への振れ(音の高さで動くレーンの幅。小さいほど、次のノーツが近い)
const BEAT_QUEST_DAN = Object.freeze({
  ev: Object.freeze([4.3, 5.1, 5.85, 6.35, 6.75, 7.2, 7.65]),
  chord: Object.freeze([0.03, 0.055, 0.08, 0.09, 0.095, 0.105, 0.11]),
  load: Object.freeze([0.16, 0.33, 0.52, 0.63, 0.66, 0.7, 0.74]),
  air: Object.freeze([0, 0, 0, 0.03, 0.04, 0.06, 0.09]),
  wide: Object.freeze([4.2, 4, 3.2, 3.1, 3.05, 2.9, 2.7]),
  sway: Object.freeze([1.4, 1.6, 2, 2.3, 2.5, 2.9, 3.4]),
  one: Object.freeze([340, 300, 265, 240, 220, 200, 185]), // 長押しの間、反対の手だけで叩く時の間(ms)
  both: Object.freeze([260, 235, 210, 185, 170, 155, 145]), // 同時押しの前後に空ける間(ms)
});
const beatQuestDanAt = (key, D) => { const a = BEAT_QUEST_DAN[key], x = Math.max(0, Math.min(6, Number(D) || 0)), i = Math.min(5, Math.floor(x)); return a[i] + (a[i + 1] - a[i]) * (x - i); };
// 叩く間(ms)の速さの重さ。170ms より空けば 0・110ms で 1・74ms より詰まると 1.6
const beatQuestGapLoad = (gap) => (gap >= 170 ? 0 : Math.min(1.6, (170 - gap) / 60));

// ── 型・種類ごとの持ち味。ev・chord・load は段の目標への倍率 / hold・slide は長押しとスライドの本数 / flick はフリックの割合 / run は速い所の置き方 ──
const BEAT_QUEST_CHART_STYLE = Object.freeze({
  eco: Object.freeze({ ev: 1.04, chord: 0.9, load: 1.15, hold: 0, slide: 0, flick: 0, run: 'melody', bias: 'beat' }),    // 省エネ = 細かい連打
  sure: Object.freeze({ ev: 0.96, chord: 0.75, load: 1.1, hold: 1, slide: 0, flick: 0, run: 'trill', bias: 'off' }),     // 精密 = 裏拍と隣り合うトリル
  crit: Object.freeze({ ev: 0.98, chord: 1.35, load: 1.05, hold: 0, slide: 0, flick: 0.13, run: 'melody', bias: 'beat' }), // 会心 = 向きのあるフリック
  heavy: Object.freeze({ ev: 0.93, chord: 1.7, load: 0.45, hold: 2, slide: 0, flick: 0.04, run: 'melody', bias: 'beat' }), // 重撃 = 長押しと同時押し
  drain: Object.freeze({ ev: 1.03, chord: 0.5, load: 1.1, hold: 0, slide: 2, flick: 0.06, run: 'zig', bias: 'beat' }),    // 削り = スライドとジグザグ
  // わざの種類(社長 12/14「回復と支援にも専用の譜面」)
  heal: Object.freeze({ ev: 0.47, chord: 0.3, load: 0.2, hold: 5, slide: 0, flick: 0, run: 'melody', bias: 'beat' }),    // 回復 = ゆったりした長押し
  buff: Object.freeze({ ev: 0.9, chord: 0.6, load: 0.2, hold: 0, slide: 0, flick: 0, run: 'stair', bias: 'beat' }),      // 強化 = 階段状の並び
  debuff: Object.freeze({ ev: 0.98, chord: 1.2, load: 0.8, hold: 0, slide: 1, flick: 0.38, run: 'melody', bias: 'beat' }), // 弱体 = フリック
  guard: Object.freeze({ ev: 0.84, chord: 4.5, load: 0.2, hold: 0, slide: 0, flick: 0, run: 'melody', bias: 'beat' }),      // 守り = 両手の同時押し
  guts: Object.freeze({ ev: 1.13, chord: 0.35, load: 1.5, hold: 0, slide: 0, flick: 0, run: 'trill', bias: 'beat' }),    // ガッツ = 真ん中の細かい連打
});
const BEAT_QUEST_CHART_MS = 4900; // 最初のノーツから最後のノーツまで。どの曲でも同じ
const BEAT_QUEST_CHART_LEAD_MS = 850, BEAT_QUEST_CHART_TAIL_MS = 400; // 区間の頭から最初のノーツまで・最後のノーツから区間の終わりまで

// ── 流れる所(曲と、その曲の何番目の所か)。表の1か所を、時刻つきの並びに開く ──
const BEAT_QUEST_STEP_CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const BEAT_QUEST_STEP_LEAD = 8; // 表の頭から最初のノーツまで(16分の数)
const beatQuestSongSecs = (songId) => { const r = typeof BEAT_QUEST_SONG_BEATS !== 'undefined' ? BEAT_QUEST_SONG_BEATS[songId] : null; return r && Array.isArray(r.s) ? r.s : []; };
const beatQuestSongSteps = (songId, k) => {
  const list = beatQuestSongSecs(songId); if (!list.length) return null;
  const at = ((Math.floor(Number(k)) || 0) % list.length + list.length) % list.length, [s0, g, , , , str, offs, sus] = list[at];
  const n = str.length, on = new Array(n), high = new Array(n), off = new Array(n).fill(0), long = new Array(n).fill(0);
  for (let i = 0; i < n; i++) { const v = BEAT_QUEST_STEP_CH.indexOf(str[i]); on[i] = v >> 3; high[i] = v & 7; }
  for (let i = 0; i < offs.length; i += 2) off[offs[i]] = offs[i + 1];
  for (let i = 0; i < sus.length; i += 2) long[sus[i]] = sus[i + 1];
  return { at, g, n, on, high, long, t: on.map((_, i) => Math.round(s0 + i * g + off[i])), t0: s0 + BEAT_QUEST_STEP_LEAD * g };
};

// ── 叩く時刻を選ぶ。音の強い所・拍の頭をなるべく取りながら、回数はちょうど count、速い連打の重さは目標どおりにする ──
//   くじで選んだ並びから始めて、1つずつ入れ替えて良くなる物だけを残す(決まった回数)。spans … 長押しの間 [[始め, 終わり], …](反対の手だけになる)
const beatQuestPickSteps = (S, first, last, count, want, D, style, spans, rnd) => {
  const m = last - first + 1, one = Math.max(BEAT_QUEST_HAND_MS, beatQuestDanAt('one', D)), g = S.g;
  const quick = g < 85 ? [2, 2, 2, 3, 4, 5, 6] : [2, 3, 4, 5, 7, 8, 9], runMax = quick[Math.max(0, Math.min(6, Math.round(D)))]; // 続けてよい速い連打の数
  const top = count / BEAT_QUEST_CHART_MS * 1000 * (S.t[last] - S.t[first] < 3500 ? BEAT_QUEST_CHART_MS / (S.t[last] - S.t[first]) : 1) * 1.32; // 1秒の中の上限(固まりを作らない)
  const val = new Float32Array(m);
  for (let i = 0; i < m; i++) {
    const k = first + i, q = (k - BEAT_QUEST_STEP_LEAD) & 3, beat = style.bias === 'off' ? [0.15, 0.3, 0.4, 0.3][q] : [0.55, 0, 0.3, 0][q];
    val[i] = (S.on[k] ? 0.35 + S.on[k] * 0.1 : -1.5) + beat + rnd() * 0.9;
  }
  // 時刻・長押しの間かどうかを先に並べておく(下の入れ替えを何百回も試すので、1回ぶんを軽くする)
  const T = new Float64Array(m), ts = new Float64Array(m), held = new Uint8Array(m);
  for (let i = 0; i < m; i++) { T[i] = S.t[first + i]; spans.forEach(([x, y], n) => { if (T[i] > x + 1 && T[i] <= y + 30) held[i] = n + 1; }); }
  const from = spans.map(([x]) => x - 1);
  const cost = (sel) => {
    let c = 0, load = 0, prev = -1, run = 1, tail = 0, n = 0;
    for (let i = 0; i < m; i++) {
      if (!sel[i]) continue;
      c -= val[i]; const t = T[i]; ts[n++] = t;
      if (prev >= 0) {
        const gap = t - prev; if (gap < 170) load += gap < 74 ? 1.6 : (170 - gap) / 60;
        if (gap < 125) { run++; if (run > runMax) c += 1.4; if (gap < 60) c += 6; } else run = 1;
        if (held[i] && gap < one && prev >= from[held[i] - 1]) c += 3 + (one - gap) / 60;
        if (gap > 560) c += (gap - 560) / 160;
      }
      prev = t; while (ts[tail] <= t - 1000) tail++; if (n - tail > top) c += 0.8 * (n - tail - top);
    }
    return c + 5 * Math.abs(load - want);
  };
  const sel = new Uint8Array(m), order = Array.from({ length: m - 2 }, (_, i) => i + 1).sort((a, b) => val[b] - val[a]);
  sel[0] = 1; sel[m - 1] = 1; for (let i = 0; i < Math.min(count - 2, order.length); i++) sel[order[i]] = 1;
  let now = cost(sel); const n = Math.max(220, m * 6);
  for (let it = 0; it < n; it++) {
    const a = 1 + Math.floor(rnd() * (m - 2)), near = rnd() < 0.5, b = near ? a + (rnd() < 0.5 ? 1 : -1) * (1 + Math.floor(rnd() * 3)) : 1 + Math.floor(rnd() * (m - 2));
    if (b < 1 || b > m - 2 || sel[a] === sel[b]) continue;
    sel[a] ^= 1; sel[b] ^= 1; const next = cost(sel);
    if (next < now + 0.25 * (1 - it / n) * rnd()) now = next; else { sel[a] ^= 1; sel[b] ^= 1; }
  }
  const out = []; for (let i = 0; i < m; i++) if (sel[i]) out.push(first + i);
  return out;
};

// ── 1つ作る ──
const beatQuestSide = (lane) => (lane < 3 ? 0 : 1);
const BEAT_QUEST_HAND_MS = 106; // 同じ手で叩き直す・長押しを離して次を叩くまでの下限。親指2本の物差し(tools/mode/rhythm-hand-model.js の 105ms)に合わせた
const beatQuestReach = (gap, lift) => (gap < (lift ? 205 : 135) ? 1 : 2); // その間に同じ手で動いてよいレーンの数(lift … 地上と空中を行き来する)
const beatQuestChartOnce = (S, D, style, foe, lenMs, seed) => {
  const rnd = beatQuestRng(seed), g = S.g, first = BEAT_QUEST_STEP_LEAD;
  // 終わり: 決めた長さにいちばん近い8分。そこに音の出だしが無ければ、前後の1つで音のある所
  let last = first + 2 * Math.round(lenMs / g / 2); last = Math.min(S.n - 1, last);
  if (!S.on[last]) { const k = [last - 1, last + 1].find((x) => x < S.n && S.on[x]); if (k) last = k; }
  const sec = lenMs / 1000, count = Math.round(beatQuestDanAt('ev', D) * style.ev * sec) + 1, chords = Math.max(foe ? 1 : 0, Math.round(count * beatQuestDanAt('chord', D) * style.chord));
  const total = count + chords, airs = Math.round(total * beatQuestDanAt('air', D)), flicks = Math.round(total * style.flick);
  const part = lenMs / BEAT_QUEST_CHART_MS, longs = [];
  // 長押し・スライド: 音がのびる所から
  const want = Math.round((style.hold + style.slide) * part) || (style.hold + style.slide ? 1 : 0), slides = style.hold ? 0 : want;
  if (want) {
    const cand = []; const heal = style.hold >= 4;
    for (let k = first; k <= last - 3; k++) if (S.on[k]) { const len = Math.max(Math.ceil(430 / g), Math.min(Math.round((heal ? 1000 : 720) / g), S.long[k] || Math.round((heal ? 800 : 560) / g))); if (k + len < last) cand.push({ k, len, v: (S.long[k] ? 1.2 : 0) + S.on[k] * 0.08 + ((k - first) % 4 === 0 ? 0.5 : (k - first) % 2 === 0 ? 0.2 : 0) + rnd() * 1.1 }); }
    cand.sort((a, b) => b.v - a.v); const room = heal ? 1 : 3;
    for (const c of cand) { if (longs.length >= want) break; if (longs.some((x) => c.k <= x.k + x.len + room && x.k <= c.k + c.len + room)) continue; longs.push(c); }
    longs.sort((a, b) => a.k - b.k);
  }
  const spans = longs.map((c) => [S.t[c.k], S.t[c.k + c.len]]);
  const picked = beatQuestPickSteps(S, first, last, count, beatQuestDanAt('load', D) * style.load * count, D, style, spans, rnd);
  for (const c of longs) if (!picked.includes(c.k)) { let b = 0; for (let i = 1; i < picked.length - 1; i++) if (Math.abs(picked[i] - c.k) < Math.abs(picked[b] - c.k) || b === 0) b = i; if (!longs.some((x) => x !== c && x.k === picked[b])) picked[b] = c.k; }
  const ks = [...new Set(picked)].sort((a, b) => a - b), n = ks.length, t = ks.map((k) => S.t[k]);
  const longAt = new Map(longs.map((c) => [c.k, c]));
  // 同時押し: 前後が空いていて、強い音の所から
  const inLong = (i) => longs.some((c) => t[i] > S.t[c.k] + 1 && t[i] < S.t[c.k + c.len] + 60);
  const chord = new Set(); if (foe && !inLong(n - 1)) chord.add(n - 1);
  for (const ease of [1, 0.85, 0.7]) {
    const both = Math.max(105, beatQuestDanAt('both', D) * ease);
    const c = ks.map((k, i) => i).filter((i) => !chord.has(i) && !inLong(i) && (i === 0 || t[i] - t[i - 1] >= both) && (i === n - 1 || t[i + 1] - t[i] >= both)).map((i) => [i, S.on[ks[i]] * 0.12 + ((ks[i] - first) % 4 === 0 ? 0.6 : 0) + rnd() * 0.8]).sort((a, b) => b[1] - a[1]);
    for (const [i] of c) if (chord.size < chords) chord.add(i);
    if (chord.size >= chords) break;
  }
  // 左右の手: 交互が基本。長押しの間は反対の手だけ
  const hands = [], lastT = [-1e9, -1e9], busy = [-1e9, -1e9]; let prev = rnd() < 0.5 ? 0 : 1;
  const free = (s, x) => busy[s] <= x - BEAT_QUEST_HAND_MS && x - lastT[s] >= BEAT_QUEST_HAND_MS;
  let stair = null; const longSide = [];
  for (let i = 0; i < n; i++) {
    const L = longAt.get(ks[i]); let s;
    if (chord.has(i) && free(0, t[i]) && free(1, t[i])) {
      hands.push([0, 1]); lastT[0] = lastT[1] = t[i]; if (L) { s = rnd() < 0.5 ? 0 : 1; busy[s] = S.t[L.k + L.len]; longSide[i] = s; } stair = null; continue;
    }
    if (style.run === 'stair') { // 階段: 同じ向きへ1段ずつ。手はレーンで決まるので、間が空いている時だけ
      if (!stair || stair.i > 5 || t[i] - t[i - 1] < 145) { stair = null; if (i < n - 3 && t[i + 1] - t[i] >= 145 && t[i + 2] - t[i + 1] >= 145 && t[i + 3] - t[i + 2] >= 145) stair = { up: S.high[ks[i + 3]] >= S.high[ks[i]], i: 0 }; }
      if (stair) { const lane = stair.up ? stair.i : 5 - stair.i; s = beatQuestSide(lane); if (free(s, t[i])) { stair.i++; hands.push([s, null, lane]); lastT[s] = t[i]; prev = s; continue; } stair = null; }
    }
    s = 1 - prev; if (t[i] - lastT[prev] > 300 && rnd() < 0.22) s = prev;
    if (!free(s, t[i])) s = 1 - s; if (!free(s, t[i])) { hands.push(null); continue; }
    if (L) { busy[s] = S.t[L.k + L.len]; longSide[i] = s; }
    hands.push([s]); lastT[s] = t[i]; prev = s;
  }
  // 空中: 同じ手の地上の音から離れた続きを、まとめて上げる
  const sky = new Array(n).fill(false);
  if (airs > 0) {
    const sidesOf = (i) => { const h = hands[i]; return !h ? [] : h.length === 2 ? [0, 1] : [h[0]]; }, size = (i) => sidesOf(i).length, hold = (i) => longSide[i] !== undefined;
    let left = airs;
    for (const [room, few] of [[250, 4], [250, 3], [250, 2], [220, 2], [250, 1], [220, 1], [190, 1], [165, 1]]) { // 行き来を減らす: まとまりの長い物から、間の空いた所へ
      for (let tryN = 0; tryN < 40 && left > 0; tryN++) {
        const a = 1 + Math.floor(rnd() * (n - 1)), len = few + Math.floor(rnd() * (few > 1 ? 4 : 5)), b = Math.min(n - 1, a + len - 1); let need = 0, ok = true;
        for (let i = a; i <= b && ok; i++) { need += size(i); if (sky[i] || hold(i) || !hands[i]) ok = false; }
        if (!ok || need > left || !need) continue;
        for (const s of [0, 1]) {
          let p = -1, q = -1; for (let i = a; i <= b; i++) if (sidesOf(i).includes(s)) { if (p < 0) p = i; q = i; } if (p < 0) continue;
          for (let i = p - 1; i >= 0 && ok; i--) if (sidesOf(i).includes(s)) { const end = hold(i) && longSide[i] === s ? S.t[longAt.get(ks[i]).k + longAt.get(ks[i]).len] : t[i]; if (!sky[i] && t[p] - end < room) ok = false; break; }
          for (let i = q + 1; i < n && ok; i++) if (sidesOf(i).includes(s)) { if (!sky[i] && t[i] - t[q] < room) ok = false; break; }
        }
        if (!ok) continue;
        for (let i = a; i <= b; i++) sky[i] = true; left -= need;
      }
      if (left <= 0) break;
    }
  }
  // フリック: 同じ手の次まで空いている、強い音
  const nextSame = (i, s) => { for (let j = i + 1; j < n; j++) { const h = hands[j]; if (h && (h.length === 2 || h[0] === s)) return t[j] - t[i]; } return 1e9; };
  const flick = new Set();
  if (flicks) {
    const c = []; hands.forEach((h, i) => { if (!h) return; for (const s of h.length === 2 ? [0, 1] : [h[0]]) if (longSide[i] !== s && nextSame(i, s) >= 175) c.push([i * 2 + s, S.on[ks[i]] * 0.12 + (h.length === 2 ? 0.7 : 0) + ((ks[i] - first) % 4 === 0 ? 0.3 : 0) + rnd() * 0.7]); });
    c.sort((x, y) => y[1] - x[1]).slice(0, flicks).forEach(([v]) => flick.add(v));
  }
  // レーン: 音の高さ。同じ所を3回続けない。速い所は型の置き方
  const sway = beatQuestDanAt('sway', D), wideAt = beatQuestDanAt('wide', D), notes = [], lastLane = [1, 4], same = [0, 0], handT = [-1e9, -1e9], handUp = [false, false], held = [-1e9, -1e9]; let zig = 0;
  hands.forEach((h, i) => {
    if (!h) return; const k = ks[i], high = S.high[k] / 7, quick = (i > 0 && t[i] - t[i - 1] < 130) || (i < n - 1 && t[i + 1] - t[i] < 130);
    for (const s of h.length === 2 ? [0, 1] : [h[0]]) {
      let lane = h.length === 3 ? h[2] : null; const lo = s * 3;
      if (lane === null) {
        if (quick && style.run === 'trill' && h.length !== 2) lane = s === 0 ? 2 : 3;
        else if (quick && style.run === 'zig' && h.length !== 2) { const z = (D < 3 ? [1, 2, 1, 2] : [0, 1, 2, 1])[zig >> 1 & 3]; lane = s === 0 ? z : 5 - z; zig++; }
        else { // 音の高さの線(真ん中から sway の幅)に、その手でいちばん近いレーン。同じ所が続いたら、となりへ
          lane = Math.max(lo, Math.min(lo + 2, Math.round(2.5 + (high - 0.5) * sway + (rnd() - 0.5) * 0.9)));
          if (lane === lastLane[s] && ++same[s] >= 2) { lane = lane === lo ? lo + 1 : lane === lo + 2 ? lo + 1 : lo + (rnd() < 0.5 ? 0 : 2); same[s] = 0; }
        }
      }
      const was = lastLane[s] - lo, reach = beatQuestReach(t[i] - handT[s], handUp[s] !== sky[i]); if (Math.abs(lane - lastLane[s]) > reach) lane = lastLane[s] + Math.sign(lane - lastLane[s]) * reach;
      if (lane !== lastLane[s]) same[s] = 0; lastLane[s] = lane; handT[s] = longSide[i] === s ? S.t[longAt.get(k).k + longAt.get(k).len] : t[i]; handUp[s] = sky[i]; if (longSide[i] === s) held[s] = handT[s];
      const w = h.length === 3 ? 2 : Math.floor(wideAt) + (rnd() < wideAt % 1 ? 1 : 0), subOf = (x) => Math.max(lo * 2, Math.min(lo * 2 + 6 - x, lane * 2 + 1 - (s === 0 ? Math.ceil(x / 2) : Math.floor(x / 2)))), sub = subOf(w); // 階段は1レーンずつ動くのが見えるよう細いまま
      const note = { type: 'TAP', timeMs: t[i], lane: sub >> 1, subLane: sub, subLaneWidth: w };
      // 太いノーツが左右交互に来る所は、真ん中をまたぐ所まで寄せて、次のノーツを近くする(同時押しと、反対の手が押さえている間は寄せない)
      const lean = h.length === 1 && w >= 3 && lane === (s === 0 ? 2 : 3) && longSide[i] !== s && !(held[1 - s] > t[i] - 120) && (w >= 4 || ((i === 0 || t[i] - t[i - 1] >= 110) && (i === n - 1 || t[i + 1] - t[i] >= 110))) ? 1 : 0; if (lean) { note.subLane += s === 0 ? 1 : -1; note.lane = s === 0 ? 2 : 3; }
      if (longSide[i] === s) {
        const L = longAt.get(k), end = S.t[L.k + L.len], near = reach < 2 ? was : null; note.endTimeMs = end;
        if (slides) { // スライド: 音の高さの動く向きへ
          const up = near !== null && near !== 1 ? near === 0 : S.high[Math.min(S.n - 1, L.k + L.len)] >= S.high[k], sw = wideAt >= 2.8 ? 3 : 2, far = 3 - sw / 2, from = lo + (up ? 0 : far), to = lo + (up ? far : 0), mid = D >= 3 ? [{ timeMs: Math.round((t[i] + end) / 2), lane: from, subLaneWidth: sw }] : [];
          Object.assign(note, { type: 'SLIDE', lane: from, endLane: to, subLaneWidth: sw, slidePoints: [{ timeMs: t[i], lane: from, subLaneWidth: sw }, ...mid, { timeMs: end, lane: to, subLaneWidth: sw }] }); delete note.subLane; lastLane[s] = lo + (up ? 2 : 0);
        } else note.type = 'HOLD';
      } else if (flick.has(i * 2 + s)) { note.type = 'FLICK'; note.flickDir = s === 0 ? 'left' : 'right'; note.subLaneWidth = Math.max(3, w); note.subLane = subOf(note.subLaneWidth) + (lean ? (s === 0 ? 1 : -1) : 0); note.lane = lean ? (s === 0 ? 2 : 3) : note.subLane >> 1; }
      if (sky[i]) note.skyHeight = 1;
      notes.push(note);
    }
  });
  notes.sort((a, z) => a.timeMs - z.timeMs || a.lane - z.lane);
  // 目標からのずれ(小さいほど良い)
  let load = 0; for (let i = 1; i < n; i++) load += beatQuestGapLoad(t[i] - t[i - 1]);
  const miss = ks.reduce((a, k) => a + (S.on[k] ? 0 : 1), 0), air = notes.reduce((a, x) => a + (x.skyHeight ? 1 : 0), 0);
  const far = Math.abs(notes.length - total) * 2 + Math.abs(load - beatQuestDanAt('load', D) * style.load * count) * 0.8 + Math.abs(air - airs) * 1.2 + miss * 0.5 + Math.abs(longs.length - want) * 2 + (flicks ? Math.max(0, flicks - flick.size) : 0);
  return { notes, far, end: t[n - 1] };
};

// ── 技の譜面 ──
// foe … 防ぐ譜面(長さがランクで変わる・締めは両手)。plain … 物語・修行なら beatQuestDanStory の { gap, ch }(段はわざのランクと Lv の差・止まる等は段 D が4以上だけ)。今週のボスは偽(段も演出も前のまま)
// take … どこをどう作るか { k: 曲の何番目の所, seed: くじの種, len: 長さの倍率の上限 }。無ければ技の id から決める(検査・デバッグ用に、いつも同じ物)
const beatQuestTechChart = (tech, songId, tier = 2, foe = false, plain = false, take = null) => {
  const own = beatQuestHash(`${tech.chartId || tech.id}|${songId}`), S = beatQuestSongSteps(songId, take ? take.k : own); if (!S) return null;
  const D = beatQuestTechDan(tech, tier, plain), kind = beatQuestChartKindOf(tech), style = (!foe && BEAT_QUEST_CHART_STYLE[kind]) || BEAT_QUEST_CHART_STYLE[tech.habit] || BEAT_QUEST_CHART_STYLE.eco;
  const seed = beatQuestHash(`${take ? take.seed : own}|${tech.id}|${D}|${foe ? 'f' : 'a'}`), lenMs = BEAT_QUEST_CHART_MS * Math.min(foe ? beatQuestFoeLen(tech) : 1, take && take.len > 0 ? take.len : 1);
  let best = null; for (let i = 0; i < 5; i++) { const c = beatQuestChartOnce(S, D, style, foe, lenMs, (seed + i * 7919) >>> 0); if (!best || c.far < best.far) best = c; if (best.far < 1.5) break; }
  const beatMs = S.g * 4, section = { startMs: S.t0 - BEAT_QUEST_CHART_LEAD_MS, endMs: S.t0 + lenMs + BEAT_QUEST_CHART_TAIL_MS, beatMs, t0: S.t0, k: S.at };
  const fx = beatQuestTechFx(tech, section, beatQuestTechFxLevel(tech, tier, plain));
  return { notes: Object.freeze(best.notes.map((n) => Object.freeze(n))), totalNotes: best.notes.length, durationMs: Math.round(section.endMs), laneCount: 6, level: Math.round(23 + 7 * D), section, fx };
};

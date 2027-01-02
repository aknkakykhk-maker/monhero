// ビートクエストの山場の敵の「見せ方」(社長 r1223-371・372「絵はそのまま、見せ方で強く」)。戦いの画面 39-beat-quest-battle.jsx の戦場から呼ぶ。見た目だけで、計算・保存には触れない。
// 絵は1枚に焼いてある(逆光・ふちの光・ひび。作り直しは docs/progress/beat-quest-foe-look-2026-12-22/boss/)。画面で動かすのは transform と opacity だけ。filter は使わない(毎コマ描き直しになる)。
// 演奏の画面では .bqp-field ごと外れるので、ここの絵と動きも一緒に無くなる。
// hw: 絵の体の半分の幅(絵の一辺に対する割合。横に広い敵を幅で縮める)。foot: 足もとの影 [中心の横の位置・半分の幅・足の裏の高さ](絵に対する%。測った所 = 絵の下から順に、足の形が並ぶ高さ)。棒の先や尻尾でなく、体を支える足に合わせる。置く場所と大きさは 39-beat-quest-field.jsx。kind: 気配の種類
const BEAT_QUEST_FOE_STAGE = (() => {
  const z = (no, kind, hot, hw, o) => Object.freeze({ no, kind, hot: Object.freeze(hot), hw, ...o });
  return Object.freeze({
    BqStory1: z(1, 'crumb', [1, .62, .20], .38, { foot: [46, 26, 95] }),
    BqStory2: z(2, 'goo', [1, .52, .34], .38, { foot: [50, 25, 95] }),
    BqStory3: z(3, 'petal', [1, .66, .26], .48, { foot: [47, 21, 89.5] }),
    BqStory4: z(4, 'vane', [1, .42, .62], .3, { foot: [49, 13, 95], prop: Object.freeze({ x: 76.3, y: 17.8, w: 52 }) }),
    BqStory5: z(5, 'gaze', [1, .70, .20], .38, { foot: [50, 11, 95] }),
    BqStory6: z(6, 'ghost', [1, .62, .20], .38, { foot: [51, 15, 95] }),
    BqDrum: z(7, 'drum', [1, .70, .28], .47, { foot: [50, 19, 95.5] }),
    BqBandMember: z(8, 'bow', [.70, .40, 1], .3, { foot: [43, 18, 94.5] }),
    BqStory9: z(9, 'fur', [1, .60, .16], .44, { foot: [35, 27, 95] }),
    BqStory10: z(10, 'rock', [1, .50, .12], .42, { foot: [50, 28, 95] }),
  });
})();
// 第19話は第8話と同じ原画を使う。種族だけで切り替えると草原の団員にも港の糸が付くため、戦いの印で分ける。
const BEAT_QUEST_PORT_STAGE = new Map();
const beatQuestPortStage = (foe) => {
  const no = foe.port.no;
  if (!BEAT_QUEST_PORT_STAGE.has(no)) {
    const body = beatQuestMonImg(foe.look || foe.sp);
    if (!body) return null;
    const hot = no === 19 ? [.82, .44, 1] : no === 15 || no === 13 ? [1, .74, .25] : [.31, .88, 1];
    const hw = [.42, .43, .46, .46, .46, .42, .43, .45, .30, .47][no - 11];
    BEAT_QUEST_PORT_STAGE.set(no, { no, kind: 'port' + no, hot, art: { body }, hw, foot: no === 19 ? [43, 18, 94.5] : [50, 25, 95] });
  }
  return BEAT_QUEST_PORT_STAGE.get(no);
};
const beatQuestFoeStageOf = (foe) => {
  if (foe && beatQuestIslandEpisode(foe.port?.no)) { const z = foe.kind === 'boss' || foe.port.no === 30 ? beatQuestIslandStage(foe) : null; return foe.kind === 'boss' ? z : null; } // 第30話の大波は、道中の間に絵を用意しておく
  if (foe && foe.port && foe.kind === 'boss') return beatQuestPortStage(foe);
  const key = foe && (foe.kind || 'boss') === 'boss' && (foe.look || foe.sp), z = key && Object.prototype.hasOwnProperty.call(BEAT_QUEST_FOE_STAGE, key) ? BEAT_QUEST_FOE_STAGE[key] : null;
  const art = z && typeof BEAT_QUEST_STORY_BOSS_ART === 'object' && BEAT_QUEST_STORY_BOSS_ART ? BEAT_QUEST_STORY_BOSS_ART[z.no] : null;
  return art ? { ...z, art } : null;
};
// ── 絵を部品ごとに動かす面 ── 1枚の絵を細かい網に載せ、耳・頭・腕・腹を別々の拍で動かす。ひびと目の光・火の粉・砂も同じ1枚の面に描くので、重ね絵が増えない。
// 座標は絵の1000四方。使えない端末(メモリの少ない端末・動きを減らす設定・WebGL が無い)では、今までの重ね絵のまま動かす
const beatQuestFoeEase = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const BEAT_QUEST_FOE_RIG = (() => {
  const E = beatQuestFoeEase, turn = (o, px, py, a, w) => { if (!w) return; const c = Math.cos(a * w), n = Math.sin(a * w), x = o[0] - px, y = o[1] - py; o[0] = px + x * c - y * n; o[1] = py + x * n + y * c; };
  const puff = (o, x, y, cx, cy, r, k) => { const d = ((x - cx) ** 2 + (y - cy) ** 2) / (r * r); if (d >= 1 || !k) return; const w = (1 - d) * (1 - d) * k; o[0] += (x - cx) * w; o[1] += (y - cy) * w; };
  const S = Math.sin, TAU = Math.PI * 2;
  // 港の原画は正方形。1枚のまま関節付近に広い移行域を取り、体に近い側から動きを減らす。
  // 息、構え、戻りは別の周期。地面にいる相手は足を固定し、水中では尾が遅れて返る。
  const portRig = (period, beats, move, spray) => ({
    period, beats, move, port: true,
    pose(t, m) {
      const a = TAU * t / period, k = m.charge, wave = S(a), lag = S(a - 1.1);
      const beat = beats.reduce((n, at) => Math.max(n, 1 - E(0, .38, Math.abs(t % period - at))), 0);
      return { wave, lag, k, beat, sway: .024 * wave + .036 * k, lift: -9 * lag - 13 * k, tip: .06 * S(a * 2 - 1.6) + .03 * lag };
    },
    emit(t, add) {
      if (spray && Math.random() < .34) add(0, spray[0] + Math.random() * 70, spray[1], 10 * S(t * 2), -50, 8, 1.3);
    },
  });
  const tide = (o, y, p, foot = 930) => { o[1] += p.lift * (1 - E(400, foot, y)); turn(o, 500, foot, p.sway, 1 - E(540, foot, y)); };
  // 回転中心から離れた所ほど移動量を抑え、端の三角形まで反転を防ぐ。
  const joint = (o, x, y, angle, weight) => {
    if (!weight) return;
    const r = (o[0] - x) ** 2 + (o[1] - y) ** 2;
    turn(o, x, y, angle, weight / (1 + r / 90000));
  };
  return {
    // 波止のつぶ。水面は残し、胸の浮きから両腕に波が伝わる。
    port11: portRig(3.6, [.7, 2.5], (o, x, y, p) => {
      tide(o, y, p, 842);
      const side = x < 500 ? -1 : 1;
      joint(o, 500 + side * 140, 478, side * (.05 * p.lag + .12 * p.k), E(104, 239, Math.abs(x - 500)) * E(410, 530, y) * (1 - E(755, 866, y)));
      puff(o, x, y, 494, 532, 135, .04 * p.beat);
    }, [238, 506]),
    // 島の9体(39-beat-quest-island-stage.jsx)
    ...(typeof beatQuestIslandRigs === 'function' ? beatQuestIslandRigs(portRig, E, joint, tide, puff) : {}),
    // 冠と両翼。水盤を軸に翼を開き、冠だけ一拍遅れる。
    port12: portRig(4, [1, 3], (o, x, y, p) => {
      const side = x < 500 ? -1 : 1;
      joint(o, 500, 648, p.sway, 1);
      joint(o, 500 + 145 * side, 570, -side * (.062 * p.lag + .11 * p.k), E(90, 327, Math.abs(x - 500)) * (1 - E(584, 754, y)));
      o[1] += p.lift + 10 * p.wave * (1 - E(325, 420, y));
    }, [745, 678]),
    // 力持ち。四つ足を残して首をかしげ、尾を振る。
    port13: portRig(3.2, [.93, 1.3], (o, x, y, p) => {
      tide(o, y, p);
      joint(o, 350, 385, p.sway * 1.8, 1 - E(270, 439, y));
      joint(o, 583, 547, p.tip - .12 * p.k, E(521, 789, x));
      o[1] += 8 * p.beat * (1 - E(380, 650, y));
    }),
    // しおり。左右の花房は逆位相。中央の軸は本の上に固定。
    port14: portRig(3.8, [.8, 2.7], (o, x, y, p) => {
      const side = x < 500 ? -1 : 1;
      tide(o, y, p);
      joint(o, 500 + side * 158, 596, p.sway + side * (.063 * p.wave - .095 * p.k), E(79, 304, Math.abs(x - 500)) * (1 - E(512, 779, y)));
      o[1] -= 12 * p.beat * (1 - E(370, 567, y));
    }, [483, 224]),
    // 踊り手。かごから上で拍をとり、傘が持ち手を中心に回る。
    port15: portRig(2.8, [.32, 1.02, 1.72, 2.42], (o, x, y, p) => {
      joint(o, 508, 672, p.sway * 1.6, 1 - E(512, 706, y));
      joint(o, 389, 407, p.tip * .7, 1 - E(197, 361, y));
      o[1] += (6 * p.beat - 8 * p.k) * (1 - E(520, 686, y));
    }, [702, 620]),
    // 綱を境に、帽子と尾が別々に揺れる。綱の端まで形を保つ。
    port16: portRig(4.6, [1.6, 3.5], (o, x, y, p) => {
      joint(o, 490, 624, p.sway * 1.35, 1 - E(409, 615, y));
      joint(o, 501, 741, p.tip * 1.24, E(700, 900, y));
      o[1] += p.lift * (1 - E(290, 583, y));
    }),
    // 弦守り。弦の両端は同じ面。髪の先と尾の飾りだけを返す。
    port17: portRig(3, [.55, 1.3, 2.05], (o, x, y, p) => {
      joint(o, 468, 618, p.sway, 1);
      joint(o, 476, 718, p.tip, E(619, 872, y));
      joint(o, 607, 288, p.sway, E(585, 725, x) * E(230, 528, y));
      o[1] += p.lift;
    }, [415, 641]),
    // 門番。槍の石突きを握り手の回りへ。潮と尾は逆向き。
    port18: portRig(4.2, [1.2, 3.3], (o, x, y, p) => {
      joint(o, 307, 552, p.sway + p.k * .085, 1 - E(263, 430, x));
      joint(o, 522, 677, -p.tip, E(543, 862, y) * E(351, 417, x));
      o[1] += p.lift;
    }, [649, 482]),
    // 弓を引く肩。手と弓を一緒に、弦の向きに沿って運ぶ。
    port19: portRig(2.6, [.42, 1.72], (o, x, y, p) => {
      tide(o, y, p);
      const w = (1 - E(422, 596, x)) * E(215, 348, y) * (1 - E(402, 537, y));
      o[0] += (16 * p.wave - 22 * p.k) * w; o[1] -= (14 * p.wave - 17 * p.k) * w;
      joint(o, 616, 299, p.sway * .63, E(527, 718, x));
    }, [486, 333]),
    // バルカ。息を吸う胸と、重みのある尾。尾の付け根の結び目は、尾と一緒に動く。
    port20: portRig(4.8, [1, 1.55, 3.7], (o, x, y, p) => {
      const w = 1 - E(510, 698, y);
      o[1] += (1.38 * p.lift - 5 * p.beat) * w;
      o[0] += (x - 500) * (.019 * p.lag + .026 * p.k) * w;
      joint(o, 782, 648, p.tip * 1.6, E(750, 960, x));
    }, [407, 153]),
    // ペザンテ: 拍は「ドン、ドドン」。腕を持ち上げて、落とす。頭は遅れてついてくる
    rock: {
      period: 5.6, beats: [0, .8, 1.05, 2.8, 3.6, 3.85],
      pose(t, m) { const c = t % 5.6, up = E(1.5, 2.55, c) * (1 - E(2.76, 2.9, c)), up2 = E(4.3, 5.35, c) * (1 - E(5.5, 5.6, c)) * .55, jolt = E(2.86, 2.92, c) * Math.exp(-Math.max(0, c - 2.92) * 5), br = S(t * TAU / 2.8);
        const k = m.charge; return { l: .085 * up + .02 * br + .10 * k, r: -.085 * up2 - .02 * S(t * TAU / 2.8 + .7) - .10 * k, head: .022 * S(t * TAU / 5.6 - .8) + .03 * jolt, nod: 5 * jolt - 5 * k + 2 * br, body: .012 * br + .016 * k - .012 * jolt, lean: m.weak * .028 * S(t * TAU / 2.3) }; },
      move(o, x, y, p) { const ex = y < 600 ? 292 : 292 - (y - 600) * .22, dn = E(270, 400, y);
        if (y < 262 && x > 385 && x < 600) { turn(o, 492, 250, p.head, 1 - E(205, 255, y)); o[1] += p.nod * (1 - E(205, 255, y)); }
        turn(o, 215, 330, p.l, dn * (1 - E(ex - 40, ex, x))); turn(o, 785, 330, p.r, dn * E(1000 - ex, 1000 - ex + 40, x));
        const f = 1 - E(520, 900, y); o[1] += (y - 955) * p.body; o[0] += (x - 500) * p.body * .5 * f; turn(o, 500, 955, p.lean, 1); },
      emit(c, add, m) { const k = m.rage ? 2 : 1; for (let i = 0; i < k; i++) add(0, 330 + Math.random() * 340, 300 + Math.random() * 380, (Math.random() - .5) * 40, -70 - Math.random() * 90, 5 + Math.random() * 7, 1.5 + Math.random()); if (c > 1.6 && c < 2.9) { add(2, 190 + Math.random() * 90, 440 + Math.random() * 160, (Math.random() - .5) * 16, 60, 9 + Math.random() * 9, 1); if (Math.random() < .35) add(1, 200 + Math.random() * 90, 420 + Math.random() * 40, (Math.random() - .5) * 60, 20, 9 + Math.random() * 9, 1.2); } },
    },
    // ハム: 音符を口もとへ寄せて、もぐもぐ。耳は根もとから遅れて揺れる
    crumb: {
      period: 3.6, beats: [.5, .9, 1.3, 1.7, 2.1],
      pose(t, m) { const c = t % 3.6, bite = E(0, .4, c) * (1 - E(.62, 1.1, c)), chew = E(.5, .7, c) * (1 - E(2.2, 2.5, c)), w = S((c - .5) * TAU / .4), br = S(t * TAU / 3.6), k = m.charge, f = 1 + m.rage * .8;
        return { arm: -.15 * bite - .02 * br - .16 * k, armL: .035 * S(t * TAU / 3.6 - .9) * f + .12 * k, head: .045 * bite + .012 * w * chew + .015 * br, nod: 7 * bite + 3.5 * w * chew * (1 - k), cheek: chew * (.20 + .13 * w), el: (.045 * S(t * TAU / 3.6 - 1.2) - .05 * bite) * f - .10 * k + .012 * w * chew, er: (.05 * S(t * TAU / 3.6 - 1.7) - .07 * bite) * f + .10 * k + .012 * w * chew, belly: .035 * br + .02 * w * chew + .05 * k, body: .010 * br + .014 * k, lean: m.weak * .034 * S(t * TAU / 2.1) }; },
      move(o, x, y, p) {
        if (y < 390) { const u = 1 - E(235, 385, y); if (x < 450) turn(o, 385, 345, p.el * (1 + .7 * u), u); else turn(o, 518, 345, p.er * (1 + .7 * u), u); }
        if (x < 592) { puff(o, x, y, 344, 440, 74, p.cheek); puff(o, x, y, 572, 440, 74, p.cheek); }
        if (y < 530 && x < 604 + (y < 340 ? 60 : 0)) { const u = 1 - E(462, 528, y); turn(o, 450, 520, p.head, u); o[1] += p.nod * u; }
        puff(o, x, y, 445, 640, 190, p.belly);
        const hi = y < 530, e = hi ? 592 : 604 + 86 * E(650, 720, y); turn(o, 576, 560, p.arm, E(e, e + (hi ? 16 : 62), x) * E(300, 345, y));
        if (y > 500 && y < 725) turn(o, 318, 566, p.armL, (1 - E(232, 306, x)) * (1 - E(672, 722, y)));
        o[1] += (y - 955) * p.body; o[0] += (x - 455) * p.body * .6 * (1 - E(700, 900, y)); turn(o, 455, 955, p.lean, 1); },
      emit(c, add) { if (c > .55 && c < 2.3 && Math.random() < .5) add(3, 448 + Math.random() * 40, 470, (Math.random() - .5) * 130, -60 - Math.random() * 70, 13 + Math.random() * 13, 1.3); },
    },
    // ここから下は、部品の表だけで動かす。parts: [重み(x, y), 軸x, 軸y, 角度(t, 怒り), 技の前の角度]・puffs: [x, y, 半径, ふくらみ(t)]・after: 仕上げのずらし
    ...(() => {
      const box = (x0, x1, y0, y1, f = 50) => (x, y) => E(x0 - f, x0, x) * (1 - E(x1, x1 + f, x)) * E(y0 - f, y0, y) * (1 - E(y1, y1 + f, y)), up = (y0, y1) => (x, y) => 1 - E(y0, y1, y), w = (amp, sec, ph = 0) => (t, r) => amp * (1 + .7 * r) * S(t * TAU / sec - ph), any = -400, all = 1400;
      const beat = (c, L, k = 6) => { let v = 0; for (const b of L) if (c >= b) v = Math.max(v, Math.exp(-(c - b) * k)); return v; };
      const rig = (period, beats, parts, puffs, emit, after, sway = .03) => ({ period, beats, thump: beats.length > 3, pose: (t, m) => ({ t, c: t % period, m, a: parts.map((p) => p[3](t, m.rage) + (p[4] || 0) * m.charge), q: puffs.map((p) => p[3](t, m)), br: S(t * TAU / 3.4), lean: m.weak * sway * S(t * TAU / 2.2) }),
        move(o, x, y, z) { parts.forEach((p, i) => { const k = p[0](x, y); if (k > .001) turn(o, p[1], p[2], z.a[i], k); }); puffs.forEach((p, i) => puff(o, x, y, p[0], p[1], p[2], z.q[i])); if (after) after(o, x, y, z); o[1] += (y - 955) * (.010 * z.br + .014 * z.m.charge); o[0] += (x - 500) * .005 * z.br; turn(o, 500, 955, z.lean, 1); }, emit });
      const R = Math.random, spray = (k, x, y, dx, dy, vx, vy, s, life) => (add) => add(k, x + (R() - .5) * dx, y + (R() - .5) * dy, (R() - .5) * vx, vy * (.6 + R() * .8), s * (.7 + R() * .7), life);
      const steam = spray(2, 500, 80, 240, 40, 60, -90, 22, 1.4), pollen = spray(0, 500, 380, 620, 260, 50, -34, 7, 2.2), violet = spray(0, 690, 270, 180, 60, 90, -90, 11, 1.8), cheer = spray(0, 500, 500, 760, 500, 30, -60, 8, 1.8), wind = spray(2, 420, 860, 500, 60, 260, -40, 16, 1.2);
      return {
        // モッチー: いらいらして、体力が減るほど丸くふくらむ。頭から湯気
        goo: rig(3.4, [0, 1.7], [[box(any, 200, 420, 720, 60), 262, 430, w(.05, 3.4, .8), .22], [box(800, all, 420, 720, 60), 738, 430, w(-.05, 3.4, .8), -.22], [up(250, 400), 500, 400, w(.018, 6.8), 0]], [[500, 640, 330, (t, m) => .05 * S(t * TAU / 3.4) + .10 * m.rage + .03 * m.weak + .05 * m.charge], [500, 350, 120, (t, m) => .05 * m.rage + .02 * S(t * TAU / 1.7)]], (c, add, m) => { if (m.rage || R() < .35) steam(add); }, (o, x, y, z) => { o[0] += Math.sin(y * .011 + z.t * 3.4) * 3 * (1 + z.m.rage) * (1 - E(700, 900, y)); }),
        // 手下のプラント: 花が茎のしなりより遅れて揺れ、鉢がはずむ
        petal: rig(2.8, [0, .7, 1.4], [[(x, y) => E(330, 372, x) * (1 - E(628, 670, x)) * (1 - E(420, 640, y)), 500, 640, w(.05, 2.8), 0], [(x, y) => (1 - E(330, 430, x)) * (1 - E(690, 780, y)), 450, 640, w(.055, 2.8, .7), .12], [(x, y) => E(570, 670, x) * (1 - E(690, 780, y)), 550, 640, w(-.055, 2.8, .9), -.12]], [[500, 800, 150, (t) => .05 * Math.abs(S(t * TAU / 1.4))]], (c, add) => { if (R() < .45) pollen(add); }, (o, x, y, z) => { o[1] -= 7 * Math.abs(S(z.t * TAU / 1.4)) * (1 - E(870, 950, y)); }),
        // ロンド: 髪と羽が風になびく(風車の羽根は別の1枚で回る)
        vane: rig(3.4, [0], [[(x, y) => (1 - E(330, 392, x)) * E(230, 280, y) * (1 - E(400, 470, y)) * E(262, 280, x), 392, 330, w(.05, 1.7), .16], [(x, y) => E(570, 610, x) * (1 - E(660, 690, x)) * E(230, 280, y) * (1 - E(480, 540, y)), 570, 330, w(-.05, 1.7, .4), -.16], [(x, y) => E(360, 380, x) * (1 - E(235, 262, y)), 500, 258, w(.022, 5.1), 0]], [], (c, add) => { if (R() < .5) wind(add); }, (o, x, y, z) => { if (x > 370 && y > 120 && y < 262) o[0] += 5 * S(z.t * 3.7 + y * .03) * E(120, 250, y) * (Math.abs(x - 500) > 62 ? 1 : 0); }),
        // スエゾー: 大きな目が、狙う子をぎょろりと追う。麦の穂はしなる
        gaze: rig(5.2, [0, 2.6], [[(x, y) => 1 - E(230, 330, y), 500, 330, w(.035, 2.6, .9), 0]], [[500, 560, 340, (t, m) => .018 * S(t * TAU / 2.6) + .03 * m.charge]], (c, add) => { if (R() < .3) cheer(add); }, (o, x, y, z) => { const c = z.c, k = 1 - E(96, 190, Math.hypot(x - 496, (y - 494) * 1.15)), q = E(.2, .34, c) * (1 - E(1.7, 1.86, c)), v = E(2.5, 2.66, c) * (1 - E(4.4, 4.56, c)); o[0] += k * (-34 * q + 30 * v) * (1 - z.m.charge) - k * 26 * z.m.charge; o[1] += k * (16 * q + 14 * v + 16 * z.m.charge) - 6 * Math.abs(S(z.t * TAU / 2.6)); }),
        // 記録帳どろぼう: 宙に浮き、しゃくり上げて、本をぎゅっと抱える。しっぽと帽子の先が遅れる
        ghost: rig(3.2, [0, .4, 1.6], [[(x, y) => E(720, 860, y) * E(440, 620, x), 470, 800, w(.09, 3.2, .9), 0], [(x, y) => (1 - E(120, 270, y)) * E(560, 640, x), 580, 270, w(.09, 3.2, 1.4), 0], [up(430, 540), 460, 540, w(.022, 3.2, .3), 0], [box(any, 320, 600, 770, 30), 300, 560, (t) => -.03 * Math.max(0, S(t * TAU / 1.6)), 0], [box(560, 700, 600, 770, 30), 610, 560, (t) => .03 * Math.max(0, S(t * TAU / 1.6)), 0]], [], (c, add) => { if (R() < .45) { const l = R() < .5; add(4, l ? 372 : 562, 500, (l ? -1 : 1) * (30 + R() * 40), -30, 10 + R() * 5, 1.1); } }, (o, x, y, z) => { const c = z.c, sob = beat(c, [0, .4], 7); o[1] += -16 * S(z.t * TAU / 3.2) - 9 * sob * (1 - E(480, 700, y)); }),
        // 太鼓: ドンドン、ドドンと左右のばちを振る。打つたびに皮がふるえて、音の輪が光る
        drum: rig(3.2, [0, .8, 1.6, 2, 2.4], [[(x, y) => (1 - E(150, 235, x)) * (1 - E(430, 560, y)), 165, 500, (t) => { const c = t % 1.6; return .30 * E(.35, 1.35, c) * (1 - E(1.5, 1.6, c)) - .10 * beat(c, [0], 5); }, -.24], [(x, y) => E(735, 800, x) * E(150, 200, y) * (1 - E(600, 680, y)), 770, 580, (t) => { const c = (t + .8) % 1.6; return -.30 * E(.35, 1.35, c) * (1 - E(1.5, 1.6, c)) + .10 * beat(c, [0], 5); }, .24]], [[430, 510, 330, (t, m) => .035 * beat(t % 3.2, [0, .8, 1.6, 2, 2.4], 7) + .04 * m.charge]], (c, add) => { if (R() < .3) cheer(add); }, (o, x, y, z) => { o[1] -= 14 * Math.abs(S(z.t * TAU / 1.6)) * (1 - E(860, 960, y)); }, .04),
        // 隊長: 弓に合わせて上半身がゆれ、燕尾が風に広がる。弦から紫の音の粉
        bow: rig(4, [0, 1, 2, 3], [[up(330, 620), 480, 640, w(.035, 4), .04], [(x, y) => 1 - E(170, 240, y), 460, 235, w(.035, 4, .8), 0], [(x, y) => (1 - E(300, 380, x)) * E(520, 660, y) * (1 - E(720, 800, y)), 380, 480, w(.08, 2.3), .14], [(x, y) => E(520, 580, x) * E(500, 620, y) * (1 - E(720, 800, y)), 520, 470, w(-.08, 2.3, .6), -.14]], [], (c, add) => { violet(add); }),
        // 力自慢: 胸で大きく息をし、しっぽと鉢巻きがなびく。歓声の金の粉
        fur: rig(2.8, [0, 1.4], [[(x, y) => E(590, 690, x) * E(330, 390, y), 590, 590, w(.085, 1.4), .10], [(x, y) => E(560, 600, x) * E(150, 175, y) * (1 - E(235, 262, y)), 565, 205, w(.12, .9), 0], [(x, y) => (1 - E(215, 285, x)) * (1 - E(180, 215, y)), 280, 90, w(.05, 2.8, 1), 0], [(x, y) => E(430, 490, x) * (1 - E(165, 190, y)), 450, 90, w(-.05, 2.8, 1), 0], [up(390, 520), 360, 540, w(.014, 2.8, .5), 0]], [[350, 640, 230, (t, m) => .045 * S(t * TAU / 2.8) + .06 * m.charge]], (c, add) => { cheer(add); }),
      };
    })(),
  };
})();
const BEAT_QUEST_FOE_GL = (() => {
  const M = .12, W = 1 + M * 2, G = 40; // 絵のまわりに取る余白(部品が動いてはみ出す分)と、網の目の数
  const VS = 'attribute vec2 p;attribute vec2 q;varying vec2 v;void main(){v=q;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision mediump float;varying vec2 v;uniform sampler2D a,g,r;uniform float gi,ri,ch,cy;uniform vec3 hot;
void main(){vec4 c=texture2D(a,v),l=texture2D(g,v),k=vec4(0.);if(ri>.01)k=texture2D(r,v)*ri;float e=gi+ch*.55;
c.rgb*=mix(vec3(1.),vec3(1.13,.88,.80),ri*.6);
c.rgb=c.rgb*(1.-l.a*min(e,1.))+l.rgb*min(e,1.)+l.rgb*max(e-1.,0.)*.8;c.rgb=c.rgb*(1.-k.a)+k.rgb*min(e+.15,1.25);
if(ch>.01){float n=0.;n+=texture2D(a,v+vec2(-.005,-.007)).a+texture2D(a,v+vec2(-.010,-.013)).a+texture2D(a,v+vec2(-.017,-.021)).a+texture2D(a,v+vec2(.008,-.011)).a+texture2D(a,v+vec2(.015,-.019)).a;n*=.2;
float b=exp(-pow((v.y-cy)*8.,2.))*ch,s=exp(-pow((v.y-cy-.22)*15.,2.))*ch,w=1.-.65*dot(c.rgb,vec3(.333));
c.rgb+=hot*c.a*w*(b*.34+s*.20+(1.-n)*ch*.62);}c.a=max(c.a,0.);gl_FragColor=c;}`;
  // 港は一枚絵なので、別の発光面・怒り面を参照しない。縮小時は一段細かい絵も混ぜ、
  // 低い縦でも輪郭と細い弦が読み取れるようにする。予告中だけ光の帯が通る。
  const portFS = `precision mediump float;varying vec2 v;uniform sampler2D a;uniform float ri,ch,cy;uniform vec3 hot;
void main(){vec4 c=texture2D(a,v,-.52);
c.rgb*=mix(vec3(1.),vec3(1.13,.88,.80),ri*.6);
if(ch>.01){float d=(v.y-cy)*8.,s=(v.y-cy-.22)*15.;
float edge=1.-texture2D(a,v+vec2(-.008,-.016)).a;
float w=1.-.65*dot(c.rgb,vec3(.333));
c.rgb+=hot*c.a*w*ch*(.34*exp(-d*d)+.20*exp(-s*s)+.46*edge);}
gl_FragColor=c;}`;
  const PV = 'attribute vec4 p;attribute vec2 k;varying vec2 z;void main(){gl_Position=vec4(p.xy,0.,1.);gl_PointSize=p.z;z=vec2(k.x,p.w);}';
  const PF = `precision mediump float;varying vec2 z;uniform vec3 hot;
void main(){vec2 d=gl_PointCoord*2.-1.;float r=length(d),k=z.x;
if(k<.5){float f=exp(-r*r*3.2)*z.y;gl_FragColor=vec4(mix(hot,vec3(1.,.95,.7),exp(-r*r*14.))*f,0.);return;}
if(k<2.5&&k>1.5){float f=max(0.,1.-r);f*=f*z.y*.5;gl_FragColor=vec4(vec3(.86,.77,.60)*f,f);return;}
if(k>3.5){float q=length(vec2(d.x*1.5,d.y+max(0.,-d.y)*.0)),f=(1.-smoothstep(.62,.78,q))*z.y;gl_FragColor=vec4(mix(vec3(.42,.74,.95),vec3(.95,1.,1.),exp(-dot(d+.2,d+.2)*8.))*f,f);return;}
vec2 e=vec2(d.x*.8+d.y*.6,d.y*.8-d.x*.6);float q=max(abs(e.x)*1.15,abs(e.y)*1.5+e.x*.25),m=1.-smoothstep(.72,.86,q),o=1.-smoothstep(.52,.62,q);
vec3 b=k<1.5?vec3(.60,.54,.44):vec3(.80,.47,.74);b*=.72+.5*step(e.y,e.x*.6-.05)+.35*exp(-dot(e+.25,e+.25)*9.);b=mix(k<1.5?vec3(.16,.12,.10):vec3(.66,.42,.20),b,o);float f=m*z.y;gl_FragColor=vec4(b*f,f);}`;
  const make = (cv, img, rig, hot) => {
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl) return null;
    const prog = (v, f) => { const P = gl.createProgram(); for (const [t, x] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, x); gl.compileShader(h); gl.attachShader(P, h); } gl.linkProgram(P); return gl.getProgramParameter(P, gl.LINK_STATUS) ? P : null; };
    const A = prog(VS, rig.port ? portFS : FS), B = prog(PV, PF); if (!A || !B) { battleFxBoostReleaseGL(gl); return null; }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const tex = (i, u) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); if (i) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); };
    // 低い縦では原画を1/10ほどに表示する。港の1枚絵だけ、透過を保ったまま
    // 半分ずつ小さい面も用意し、細い弦・ひれ・毛先の輪郭が揺れるのを抑える。
    if (rig.port) {
      const tile = document.createElement('canvas');
      tile.width = tile.height = 512;
      const c = tile.getContext('2d');
      if (c) {
        c.imageSmoothingQuality = 'high';
        c.drawImage(img[0], 0, 0, 512, 512);
        tex(tile, 0);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        tile.width = tile.height = 0;
      } else tex(img[0], 0);
    } else img.forEach(tex);
    const n = (G + 1) * (G + 1), P = new Float32Array(n * 2), Q = new Float32Array(n * 2), I = new Uint16Array(G * G * 6), solid = []; let j = 0;
    const see = (() => { const k = document.createElement('canvas'), N = G * 4; k.width = k.height = N; const c = k.getContext('2d', { willReadFrequently: true }); c.drawImage(img[0], 0, 0, N, N); const f = c.getImageData(0, 0, N, N).data; for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) if (f[((y * 4 + 1) * N + x * 4 + 1) * 4 + 3] > 250 && f[((y * 4 + 2) * N + x * 4 + 2) * 4 + 3] > 250) solid.push([x, y]); if (!solid.length) throw new Error('foe art is blank'); /* 体の絵だけで見る。光の絵と合わせて見ると、体が空でも通って、光だけの敵になる */ for (const i of img.slice(1)) if (i) c.drawImage(i, 0, 0, N, N); const d = c.getImageData(0, 0, N, N).data; k.width = k.height = 1; return (x, y) => { for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) if (d[((y * 4 + b) * N + x * 4 + a) * 4 + 3]) return true; return false; }; })(); // 絵の無い升は描かない
    for (let y = 0; y <= G; y++) for (let x = 0; x <= G; x++) { const i = y * (G + 1) + x; Q[i * 2] = x / G; Q[i * 2 + 1] = y / G; if (x < G && y < G && see(x, y)) { I.set([i, i + 1, i + G + 1, i + 1, i + G + 2, i + G + 1], j); j += 6; } } if (!j) throw new Error('foe art is blank'); // 空の絵のまま動かすと、下の <img> まで隠れる
    const buf = (t, d, u) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; }, bp = buf(gl.ARRAY_BUFFER, P, gl.DYNAMIC_DRAW), bq = buf(gl.ARRAY_BUFFER, Q, gl.STATIC_DRAW); buf(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
    const MAX = 90, D = new Float32Array(MAX * 6), bd = buf(gl.ARRAY_BUFFER, D, gl.DYNAMIC_DRAW), bits = [], U = {}; for (const k of ['a', 'g', 'r', 'gi', 'ri', 'ch', 'cy', 'hot']) U[k] = gl.getUniformLocation(A, k); const hotB = gl.getUniformLocation(B, 'hot');
    const a0 = gl.getAttribLocation(A, 'p'), a1 = gl.getAttribLocation(A, 'q'), b0 = gl.getAttribLocation(B, 'p'), b1 = gl.getAttribLocation(B, 'k'); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    const cx = (x) => (x / 1000 + M) / W * 2 - 1, cy = (y) => 1 - (y / 1000 + M) / W * 2, add = (k, x, y, vx, vy, s, life) => { if (bits.length < MAX) bits.push({ k, x, y, vx, vy, s, life, t: 0 }); }, o = [0, 0]; let owe = 0;
    return {
      draw(t, dt, m) {
        if (gl.isContextLost()) return false; const z = rig.pose(t, m), c = t % rig.period, px = cv.width / W / 1000;
        for (let i = 0; i < n; i++) { const x = Q[i * 2] * 1000, y = Q[i * 2 + 1] * 1000; o[0] = x; o[1] = y; rig.move(o, x, y, z); P[i * 2] = cx(o[0]); P[i * 2 + 1] = cy(o[1]); }
        let hit = 0; for (const b of rig.beats) { const d = c - b; if (d >= 0) hit = Math.max(hit, Math.exp(-d * 3.4)); }
        gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(A);
        gl.uniform1i(U.a, 0); gl.uniform1i(U.g, 1); gl.uniform1i(U.r, 2); gl.uniform1f(U.gi, (rig.beats.length > 1 && (img[2] || rig.thump) ? .84 + .42 * hit : .82 + .18 * Math.sin(t * 1.75)) + .15 * m.rage); gl.uniform1f(U.ri, m.rage); gl.uniform1f(U.ch, m.charge); gl.uniform1f(U.cy, 1.15 - (t * .62 % 1) * 1.45); gl.uniform3fv(U.hot, hot);
        gl.bindBuffer(gl.ARRAY_BUFFER, bp); gl.bufferSubData(gl.ARRAY_BUFFER, 0, P); gl.enableVertexAttribArray(a0); gl.vertexAttribPointer(a0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, bq); gl.enableVertexAttribArray(a1); gl.vertexAttribPointer(a1, 2, gl.FLOAT, false, 0, 0); gl.drawElements(gl.TRIANGLES, j, gl.UNSIGNED_SHORT, 0);
        owe += dt; while (owe > .1) { owe -= .1; rig.emit(c, add, m); if (m.charge > .3) { const q = Math.random() * 6.283, d = 300 + Math.random() * 170; add(0, 480 + Math.cos(q) * d, 520 + Math.sin(q) * d, -Math.cos(q) * d * 1.1, -Math.sin(q) * d * 1.1, 9 + Math.random() * 9, .8); } }
        let k = 0; for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t >= b.life) { bits.splice(i, 1); continue; } if (b.k === 1 || b.k >= 3) b.vy += 620 * dt; else if (b.k === 2 && b.vy >= 0) b.vy += 130 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const f = b.t / b.life; D.set([cx(b.x), cy(b.y), b.s * px * 2 * (b.k === 2 ? 1 + f * 1.6 : 1), Math.min(1, f * 9) * (b.k === 0 ? 1 - f : Math.min(1, (1 - f) * 4)), b.k, 0], k++ * 6); }
        if (k) { gl.useProgram(B); gl.uniform3fv(hotB, hot); gl.bindBuffer(gl.ARRAY_BUFFER, bd); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D.subarray(0, k * 6)); gl.enableVertexAttribArray(b0); gl.vertexAttribPointer(b0, 4, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(b1); gl.vertexAttribPointer(b1, 2, gl.FLOAT, false, 24, 16); gl.drawArrays(gl.POINTS, 0, k); }
        return true;
      },
      // 描いた直後に呼ぶ: 体が本当に塗れたか(絵は届いても、面へ送った物が空の事がある)。体の中の24か所を見て、半分より多く塗れていればよい
      filled() { const one = new Uint8Array(4), st = Math.max(1, Math.floor(solid.length / 24)); let all = 0, ok = 0; for (let i = 0; i < solid.length; i += st) { const [x, y] = solid[i]; gl.readPixels(Math.round(((x + .5) / G + M) / W * cv.width), Math.round((1 - ((y + .5) / G + M) / W) * cv.height), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); all++; if (one[3]) ok++; } return ok * 2 > all; },
      free() { battleFxBoostReleaseGL(gl); },
    };
  };
  return { make, usable: () => typeof BATTLE_FX_BOOST !== 'undefined' && BATTLE_FX_BOOST.usable() };
})();
const BeatQuestFoePuppet = ({ art, kind, hot, mode, onReady }) => {
  const ref = React.useRef(null), now = React.useRef(mode), [again, setAgain] = React.useState(0); now.current = mode;
  React.useEffect(() => {
    const cv = ref.current; let dead = false, K = null, raf = 0, off = null, nap = null, last = 0, t = 0, c = 0, rg = now.current.rage, wk = now.current.weak; if (!cv) return undefined;
    const load = async (u) => { if (!u) return null; const i = await SURE_ART.load(u); if (!i) throw new Error('foe art'); return i; };
    // 縦横切り替え後も前の小さい解像度を引き伸ばさない。最初の章には追加しない。
    const orient = () => {
      const p = Math.min(660, Math.round(cv.clientWidth * Math.min(2, window.devicePixelRatio || 1)));
      if (K && p > 0 && p !== cv.width) cv.width = cv.height = p;
    };
    if (BEAT_QUEST_FOE_RIG[kind]?.port) window.addEventListener('resize', orient);
    const stop = () => {
      window.removeEventListener('resize', orient);
      cancelAnimationFrame(raf); if (off) off();
      if (K) { K.free(); K = null; }
    };
    const run = () => { if (beatQuestCalmDraw) off = beatQuestCalmDraw(draw); else raf = requestAnimationFrame(tick); }; // 背景や息づかいと同じ時計で描く(別々に描くと、画面を重ね直す回数が足し算になる)
    const tick = (at) => { if (dead) return; raf = requestAnimationFrame(tick); if (at - last >= 40) draw(at); }; // 時計の無い端末: 1秒に24コマまで
    const draw = (at) => { if (dead) return; const d = at - last; last = at;
      const root = cv.closest('[data-beat-quest-battle]'); if (document.hidden || root && root.hasAttribute('data-bq-scene-wait')) return; // 技の場面で隠れている間は描かない
      const s = Math.min(.05, d / 1000), m = now.current, go = (a, b, r) => a + Math.max(-s * r, Math.min(s * r, b - a)); t += s * (1 + .45 * rg); c = go(c, m.charge, 1.6); rg = go(rg, m.rage, 1.2); wk = go(wk, m.weak, 1);
      if (!K.draw(t, s, { charge: c, rage: rg, weak: wk })) { dead = true; stop(); onReady(false); } };
    Promise.all([art.body, art.glow, art.rage].map(load)).then((L) => { if (dead) return; const px = Math.min(660, Math.round(cv.clientWidth * Math.min(2, window.devicePixelRatio || 1))); if (!px) return; cv.width = cv.height = px; try { K = BEAT_QUEST_FOE_GL.make(cv, L, BEAT_QUEST_FOE_RIG[kind], hot); if (K) { K.draw(0, 0, { charge: 0, rage: rg, weak: wk }); if (!K.filled()) throw new Error('foe art is blank'); } } catch (e) { if (!K) { const g = cv.getContext('webgl'); if (g) battleFxBoostReleaseGL(g); } stop(); if (again < 4) nap = SURE_ART.soon(() => setAgain((n) => n + 1), again); return; } /* 体が空なら、1枚絵のまま。間をあけて、新しい面で作り直す(4回まで) */ if (!K) return; onReady(true); run(); }).catch(() => {});
    return () => { dead = true; if (nap) nap(); stop(); onReady(false); }; // 片づけたら、1枚絵へ戻す
  }, [art, kind, again]);
  return <canvas key={again} ref={ref} className="puppet" aria-hidden="true" />;
};
// 通常技の戦場は、動かす相手を1枚の画像で受け取る。第19・20話のみ同じ線を
// 読み込み時にその上に焼く。保持するのはこの画面内に限り各1枚、解いた後は原画へ戻す。
// どの線も、体の手前を通る所だけを描く。両端は体の線で止めるので、裏へ回って巻いて見える。色と太さは [色, 太さ] を下から順に重ねる
//   k … 太さの倍率。団員の糸は細く、バルカの結び目は遠くからも見えるように太く
const BEAT_QUEST_PORT_INK = [['#29142e', 10], ['#b55a98', 5.6], ['#f4b9de', 1.7]], BEAT_QUEST_PORT_FINE = .76;
// 封じ糸の団員: 足 … 両すねに3周ずつと、その間のたるみ / 弓 … 手首に3周 → 手の甲 → 弓に4周。手首から足へ垂れる1本
//   [線, 体の形]。体の形がある線は、その中だけに描く(すね・手袋・弓の線で切れるので、切り口が外に出ない)
const BEAT_QUEST_PORT_STRANDS = [
  [['M353 821Q405 870 460 822'],
    ['M308 802Q338 822 371 796M306 814Q337 834 367 808M306 826Q336 846 362 820', 'M314.6 785L313.9 800 312.9 815 311.9 830 309.4 848 352.1 848 354.4 830 359.4 815 364.9 800 371.4 785Z'],
    ['M446 802Q476 822 505 798M449 814Q477 834 505 810M452 826Q478 846 505 822', 'M445.6 785L449.9 800 454.1 815 457.6 830 459.1 848 502.9 848 500.1 830 500.4 815 500.9 800 501.9 785Z']],
  [['M370 375Q398 356 431 371M356 401C331 470 372 560 344 640S324 758 318 803'],
    ['M358 362Q349 385 356 408M366 359Q358 383 364 407M374 356Q367 381 372 406', 'M346 376L351 371.5 356 370.3 363 367.9 377 362.9 388 358.3 388 397 373 400.4 366.7 400.7 357.5 402 348 399.5 343 397Z'],
    ['M440 341Q455 345 461 360M449 331Q464 335 470 350M458 321Q473 325 479 340M467 310Q482 314 488 329', 'M437 364.5L450 349 472.5 320 485.5 303 501 305 486 323.5 463 350.5 449 368.5Z']],
];
// バルカ: 尾の付け根に3周。前ひれが手前にあるので、ひれの線(clip)で隠す。結び目の中心が at、輪は巻いた向き(turn)
const BEAT_QUEST_PORT_TIE = {
  at: [810, 665], turn: 33,
  clip: 'M734 568L752 606 765 643 773 674 778 699 776 718 766 730 770 860 1000 860 1000 500 734 500Z',
  band: 'M746 612Q790 656 835 667M744 614Q784 663 830 677M738 622Q778 672 825 687',
  loop: 'M0 0C-2-30 60-34 50-6Q42 11 0 0M0 0C2-30-60-34-50-6Q-42 11 0 0',
  tail: 'M0 0Q-12 22-20 56M0 0Q14 26 11 64',
};
const beatQuestPortInk = (g, d, k = 1) => { const path = new Path2D(d); for (const [color, w] of BEAT_QUEST_PORT_INK) { g.strokeStyle = color; g.lineWidth = w * k; g.stroke(path); } };
const beatQuestPortDressed = (stage, src) => {
  if (stage.dressed || stage.pending || ![19,20].includes(stage.no) || typeof Path2D !== 'function') return;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 640;
  const g = cv.getContext('2d');
  if (!g) return;
  g.imageSmoothingQuality = 'high';
  g.scale(.64,.64);
  g.drawImage(src,0,0,1000,1000);
  if (!SURE_ART.inked(cv)) { SURE_ART.count(stage.art.body); /* 受け取れているのに描けない時も、間を延ばしていく */ stage.pending = true; cv.width = cv.height = 1; SURE_ART.until(stage.art.body, (im) => { stage.pending = false; beatQuestPortDressed(stage, im); }); return; } // 届いたのに描くと空。線だけの絵を控えに残さない
  g.lineCap = 'butt'; // 端は体の線で切れて、裏へ回って見える
  g.lineJoin = 'round';
  if (stage.no === 19) for (const [d, body] of BEAT_QUEST_PORT_STRANDS.flat()) { g.save(); if (body) g.clip(new Path2D(body)); beatQuestPortInk(g, d, BEAT_QUEST_PORT_FINE); g.restore(); }
  else {
    const T = BEAT_QUEST_PORT_TIE;
    g.clip(new Path2D(T.clip));
    beatQuestPortInk(g, T.band);
    g.translate(...T.at);
    beatQuestPortInk(g, T.tail);
    g.rotate(T.turn * Math.PI / 180); beatQuestPortInk(g, T.loop);
    g.beginPath(); g.arc(0, 0, 10, 0, Math.PI * 2); g.fillStyle = '#e58fc4'; g.fill(); g.lineWidth = 4.5; g.strokeStyle = '#29142e'; g.stroke();
  }
  stage.pending = true;
  try {
    cv.toBlob(blob => {
      stage.pending = false;
      if (blob) stage.dressed = URL.createObjectURL(blob);
    });
  } catch (e) { stage.pending = false; }
};
const BEAT_QUEST_BRACE_STAMP = [{ opacity: 0, transform: 'translate(-50%,-50%) scale(1.9) rotate(-5deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(.94) rotate(-3deg)', offset: 0.45, easing: 'ease-out' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(-3deg)' }]; // 「受け止めた！」の出方
// 大技の構えに入った時の、力をためる音(戦いの画面で、その番に1回だけ)
const BEAT_QUEST_BRACE_SE = { key: '', file: 'audio/se-raid-charge.mp3', db: -7 };
const useBeatQuestBraceSe = (on, key) => React.useEffect(() => { if (!on || BEAT_QUEST_BRACE_SE.key === key) return; BEAT_QUEST_BRACE_SE.key = key; if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') Audio_.fgPlaySeFile(BEAT_QUEST_BRACE_SE.file, { db: BEAT_QUEST_BRACE_SE.db, now: true, wanted: beatQuestSeSoon() /* 遅い回線で、数秒あとに鳴らさない */ }); }, [on, key]);
// 大技を弾き返されたボスの動き(試合の舞台の、技を出した側の姿勢に重ねる)。q … 当たってからのミリ秒・h … 体の高さ・d … 後ろの向き。はじかれて跳ね、後ろへ大きくのけぞり、ふらついたまま残る
const BEAT_QUEST_BRACE_REEL = Object.freeze({ at: 240, mark: 760, end: 2250, short: 1500, se: [[240, 'audio/se-mb-p-clang.mp3', -4], [250, 'audio/se-mb-guard-hit.mp3', -3], [570, 'audio/se-bq-low-2.mp3', -6], [760, 'audio/se-mb-p-crack.mp3', -4], [800, 'audio/se-mb-p-glass-break.mp3', -7]] });
const beatQuestBraceReel = (p, q, h, d) => {
  const u = msxO3(msxPr(q, BEAT_QUEST_BRACE_REEL.at, 260)); if (!(u > 0)) return p;
  const v = q - BEAT_QUEST_BRACE_REEL.at, hop = Math.sin(Math.PI * msxPr(v, 0, 330)) * h * 0.16 + Math.sin(Math.PI * msxPr(v, 330, 190)) * h * 0.045, sway = Math.sin(v / 190) * 0.05 * msxPr(v, 420, 300), lean = 0.44 - 0.15 * msxEz(msxPr(v, 330, 380)) + sway, hit = msxDec(v, 330, 200), k = (a, b) => a + (b - a) * u;
  return { ...p, x: k(p.x || 0, d * h * 0.07), y: k(p.y || 0, 0) - hop, r: k(p.r || 0, d * lean), spin: k(p.spin || 0, 0), sx: k(p.sx == null ? 1 : p.sx, 1) * (1 + 0.10 * hit), sy: k(p.sy == null ? 1 : p.sy, 1) * (1 - 0.11 * hit), a: 1 };
};
const BeatQuestFoeStage = ({ foe, stage, down, turn, brace = false, open = 0, lit }) => {
  if (stage.no === 20 || beatQuestIslandRace(stage.no)) down = false; // 倒さずに終わる相手
  const pose = !down && foe.port && beatQuestPortPose(foe);
  const PoseBox = foe.port && beatQuestPortPlans(stage.no) ? 'div' : React.Fragment;
  const back = !!pose && beatQuestIslandEpisode(stage.no) && ['wind', 'surf', 'tune', 'chord'].includes(pose[0]); // 第3章の風と波の幕・音符は、体の後ろ
  const air = pose && stage.no === 20 ? foe.port.breath || 0 : 0;
  const [bad, lost] = useSureArtBad(stage.art.body), [live, setLive] = React.useState(false), [drawn, setDrawn] = React.useState(false) /* 体の絵が届いた。届くまで、光だけを先に浮かせない */, can = React.useRef(BEAT_QUEST_FOE_GL.usable()).current;
  const r = foe.hp / Math.max(1, foe.hpMax), mood = down ? 'down' : r <= .25 ? 'rage weak' : r <= .5 ? 'rage' : '';
  const v = { '--hw': stage.hw, '--tall': stage.tall || 1, '--fx': `${stage.foot[0]}%`, '--fr2': `${stage.foot[1]}%`, '--fy': `${stage.foot[2]}%`, '--up': `${95.5 - stage.foot[2]}%`, '--shade': stage.art.shade ? `url('${stage.art.shade}')` : 'none' };
  return (<>
    <i className="bqfl-sun" aria-hidden="true" />
    <div className={`bqp-foe-art bqfl ${stage.kind} ${mood}${live && !down && !bad ? ' live' : ''}${down ? '' : brace ? ' brace' : open ? ' open' : ''}`} data-beat-quest-foe-stage={stage.no} data-pose={pose?.[0]} style={v}>
      {brace && !down ? <i className="kamae" aria-hidden="true"><i /><i /><i /><i /></i> : null}
      {!down ? <><i className="dust d1" /><i className="dust d2" /><i className="dust d3" /></> : null}
      <i className="shade" /><i className="foot" />
      {stage.prop ? <img className="spin" src={stage.art.prop} alt="" draggable={false} style={{ '--px': `${stage.prop.x}%`, '--py': `${stage.prop.y}%`, '--pw': `${stage.prop.w}%` }} /> : null}
      {back ? <BeatQuestPortSignal pose={pose} air={air} back /> : null}
      <PoseBox {...(PoseBox === React.Fragment ? {} : { className: 'bqpt-pose', style: air ? { '--swell': (1 + air*.025) + ' ' + (1 + air*.014) } : undefined })}>
      <div className="body">
        <img className={`art${down ? ' down' : ''}`} src={bad ? beatQuestMonImg(foe.look || foe.sp) : stage.art.body} onLoad={(e) => { setDrawn(true); if (foe.port) beatQuestPortDressed(stage, e.currentTarget); }} onError={bad ? undefined : lost} alt="" draggable={false} />
        {!down && !bad && stage.art.glow ? <><img className="glow" src={stage.art.glow} alt="" draggable={false} style={drawn ? undefined : { visibility: 'hidden' }} />{stage.art.rage ? <img className="ragecrack" src={stage.art.rage} alt="" draggable={false} style={drawn ? undefined : { visibility: 'hidden' }} /> : null}</> : null}
      </div>
      {foe.port ? <BeatQuestPortSign foe={foe} lit={lit} /> : null}
      {can && !down && !bad ? <BeatQuestFoePuppet art={stage.art} kind={stage.kind} hot={stage.hot} mode={{ charge: turn || brace ? 1 : 0, rage: r <= .5 ? 1 : 0, weak: r <= .25 ? 1 : 0 }} onReady={setLive} /> : null}
      </PoseBox>
      {pose && !back ? <BeatQuestPortSignal pose={pose} air={air} /> : null}
      {brace && !down ? <i className="kamae2" aria-hidden="true"><i /><i /></i> : null}
    </div>
    {open && !down ? <span className="bqfl-open" data-beat-quest-foe-open role="img" aria-label={`ボスの体勢が崩れている。被ダメージ +${open}%`}><i /><b>+{open}%</b></span> : null}
  </>);
};
// ボスの登場: 影が立つ → 足音が2つ(近づくたびに大きく・地面が沈んで、ちりが上がる) → 光が当たって名前と一緒に大きく出る。
// 初めて会った時は約2.9秒、この画面を開いている間の2回目からは約1.3秒。技の演出の段が「短く」なら短い方、「なし」なら出さない。押すと飛ばせる
const BEAT_QUEST_FOE_MET = new Set();
// 戦いの画面と技の場面で使う敵の絵。山場の姿があればそれを、無ければ今までの絵を返す(場面が変わっても同じ姿に見えるように)
const beatQuestFoeImg = (foe) => {
  const z = beatQuestFoeStageOf(foe);
  if (z?.dressed && !foe.port?.untied && foe.hp > 0) return z.dressed;
  return z ? z.art.body : beatQuestMonImg(foe.look || foe.sp);
};
const BEAT_QUEST_FOE_FX = { mode: () => beatQuestFxLen() }; // 技の演出の段('full' ふつう / 'short' 短く / 'none' なし)。味方の技と同じ段を読む(39-beat-quest-aura.jsx)
const beatQuestFoeFxMode = () => BEAT_QUEST_FOE_FX.mode();
const BeatQuestFoeEntrance = ({ b, stage, onDone }) => {
  const [, redraw] = React.useState(0), [lit, setLit] = React.useState(false); // lit … 体の絵が届いた。届くまで、目の光だけを先に出さない
  React.useEffect(() => { let on = true; if (stage.ready) void stage.ready.then(() => { if (on) redraw(1); }); return () => { on = false; }; }, []);
  const long = React.useRef(!BEAT_QUEST_FOE_MET.has(stage.no) && beatQuestFoeFxMode() === 'full').current, hit = long ? 1500 : 240;
  // 逆光が晴れたときから、戦いと同じ位置に糸を出す。縦長でも原画と糸の下端を合わせる。
  const tied = b.foe.port?.no === 19 || (b.foe.port?.no === 20 && !b.foe.port.untied);
  React.useEffect(() => { BEAT_QUEST_FOE_MET.add(stage.no); const spare = {}, dB = BEAT_QUEST_SE.master, on = typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function', T = [];
    if (on) for (const [at, key, db] of long ? [[0, 'boss-rise', -9], [490, 'k-quake-2', -7], [1040, 'k-quake-1', -3], [hit, 'boss-slam', 0], [hit + 20, 'low-3', -3], [hit + 260, 'mb-p-clang', -3]] : [[0, 'foe-wave', -6], [hit, 'boss-slam', -1], [hit + 260, 'mb-p-clang', -4]]) T.push(setTimeout(() => beatQuestSeNow(beatQuestSeFile(key), { db: dB + db }, spare), at));
    T.push(setTimeout(onDone, long ? 2900 : 1300)); return () => T.forEach(clearTimeout); }, []);
  return (
    <div className={`bqfi${long ? ' long' : ''}${tied ? ' tied' : ''}${b.foe.port?.no === 20 ? ' whole' : ''}`} data-beat-quest-boss-intro={long ? 'long' : 'short'} onClick={onDone}>
      <div className="ground"><i className="sky" /><i className="sun" />
        <div className="art"><i className="pit" /><img className="dark" src={stage.art.body} alt="" draggable={false} /><img className="lit" src={stage.art.body} alt="" draggable={false} onLoad={() => setLit(true)} />{stage.art.glow ? <img className="eyes" src={stage.art.glow} alt="" draggable={false} style={lit ? undefined : { visibility: 'hidden' }} /> : null}
          {tied ? <BeatQuestPortSign foe={b.foe} /> : null}
        </div>
        {long ? ['s1', 's2', 's3'].map((k) => <i key={k} className={`step ${k}`}><i /><i /><i /></i>) : <i className="step s3"><i /><i /><i /></i>}
      </div>
      <BeatQuestCelPlate el={beatQuestCelElOf(b.foe)} name={b.foe.name} at={hit + 260} />
    </div>
  );
};
// 手下の戦い: 同じ夕日の中に立たせるだけの軽い形(動かない重ねが1枚と、絵の形に抜いた明暗が1枚)
const BeatQuestFoeLight = ({ src, sp }) => {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => { // 下の絵(BeatQuestBodyImage)と同じだけ、体の芯を寄せる
    const el = ref.current, anchor = beatQuestBodyAnchor(sp, src, false, true, false), b = anchor && ART_CONTENT_BOXES[_artKeyOf(src)]; if (!b) { el.style.translate = ''; return undefined; }
    const put = () => { const [x, y] = beatQuestBodyArtOffset(anchor, null, el.clientWidth, el.clientHeight, b[4], 1, false); el.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`; };
    put(); const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(put) : null; if (ro) ro.observe(el); return () => { if (ro) ro.disconnect(); };
  }, [src, sp]);
  return <i ref={ref} className="bqfl-lit" aria-hidden="true" style={{ '--art': `url('${src}')` }} />;
};
const BEAT_QUEST_FOE_STAGE_CSS = `
.bqfl-sun{position:absolute;inset:0;pointer-events:none;background:var(--bqfl-sun,radial-gradient(46% 40% at 57% 34%,#fff1b87a,#ffd98a30 55%,transparent 78%),linear-gradient(#2b1a3a70,#2b1a3a24 34%,transparent 52%),radial-gradient(90% 80% at 56% 46%,transparent 52%,#160c1c8c))}
.bqp-foe-art.bqfl img{filter:none;animation:none}
.bqp-foe-art.bqfl::before{left:8%;right:8%;bottom:calc(var(--up,0%) - 1.5%);height:12%;background:radial-gradient(50% 50%,#0f0806d9,#0f08067a 56%,transparent)}
.bqfl-lit{position:absolute;inset:0;pointer-events:none;-webkit-mask:var(--art) center bottom/contain no-repeat;mask:var(--art) center bottom/contain no-repeat;background:linear-gradient(0deg,#1d1226b8 2%,#2b1a3a80 26%,#2b1a3a30 58%,transparent 78%),linear-gradient(158deg,#ffe2a066,transparent 34%);transform-origin:50% 100%}
.bqfl .body{position:absolute;inset:0;transform-origin:50% 96%;animation:bqflBreath 3.6s ease-in-out infinite;will-change:transform}
.bqp-foe-art.bqfl img.spin{inset:auto;left:calc(var(--px) - var(--pw)/2);top:calc(var(--py) - var(--pw)/2);width:var(--pw)!important;height:var(--pw)!important;transform-origin:50% 50%;animation:bqflSpin 9s linear infinite!important}.bqfl.rage img.spin{animation-duration:3.4s!important}.bqfl.down img.spin{opacity:.4;animation:none!important}
/* 大技の構え: 体が沈んで力をため、足もとが光り、手描きの炎のような気が体の後ろから立ちのぼる。4枚を順に出して、とぎれない炎にする */
.bqfl.brace{transform-origin:50% 96%;animation:bqflKamae 1.4s ease-in-out infinite}
.bqfl :is(.kamae,.kamae2){position:absolute;inset:0;pointer-events:none;--fl:url('images/success/fx/peak-flame.webp')}
.bqfl .kamae::before{content:'';position:absolute;left:calc(var(--fx) - var(--fr2)*2.1);width:calc(var(--fr2)*4.2);top:calc(var(--fy) - 8%);height:16%;border-radius:50%;background:radial-gradient(50% 50%,#fff0b0 0,#ffb03ce6 22%,#f0521f99 50%,transparent 74%);animation:bqflKamaeRing 1.4s ease-in-out infinite}
.bqfl :is(.kamae,.kamae2) i{position:absolute;bottom:calc(100% - var(--fy) - 3%);left:calc(var(--c) - var(--w)/2);width:var(--w);height:var(--h);background:var(--fl) 50% 100%/100% 100% no-repeat;transform-origin:50% 96%;opacity:0;animation:bqflKamaeUp 1.5s var(--kd) linear infinite}
.bqfl .kamae i:nth-child(1){--c:calc(50% - var(--hw)*70%);--w:62%;--h:92%;--kd:0s;--m:1}.bqfl .kamae i:nth-child(2){--c:calc(50% + var(--hw)*66%);--w:64%;--h:98%;--kd:-.42s;--m:-1}.bqfl .kamae i:nth-child(3){--c:46%;--w:92%;--h:122%;--kd:-.8s;--m:-1}.bqfl .kamae i:nth-child(4){--c:54%;--w:88%;--h:116%;--kd:-1.16s;--m:1}
.bqfl .kamae2 i:nth-child(1){--c:calc(var(--fx) - var(--fr2)*1.5);--w:26%;--h:26%;--kd:-.2s;--m:1}.bqfl .kamae2 i:nth-child(2){--c:calc(var(--fx) + var(--fr2)*1.5);--w:28%;--h:30%;--kd:-.9s;--m:-1}
@keyframes bqflKamae{0%,100%{transform:translateY(1%) scale(1.02,.975)}50%{transform:translate(-1.2%,2%) scale(1.05,.945) rotate(-1.2deg)}}
@keyframes bqflKamaeRing{50%{transform:scale(1.16,1.24);opacity:.7}}
@keyframes bqflKamaeUp{0%{opacity:0;transform:scale(calc(var(--m)*.82),.62) skewX(3deg)}22%{opacity:.95;transform:scale(calc(var(--m)*.94),.9) skewX(-2deg)}58%{opacity:.85;transform:translateY(-2%) scale(var(--m),1.05) skewX(3deg)}100%{opacity:0;transform:translateY(-12%) scale(calc(var(--m)*.9),1.2) skewX(-3deg)}}
/* 大技を受け止められて、体勢が崩れている間: 後ろへ傾いてふらつき、割れた盾の印が体に付く */
.bqfl.open{transform-origin:50% 96%;animation:bqflOpen 2.4s ease-in-out infinite}
@keyframes bqflOpen{0%,100%{transform:rotate(5deg) translateX(1%)}50%{transform:rotate(8.5deg) translateX(2.5%)}}
.bqfl-open{position:absolute;z-index:3;right:calc(var(--fr) + 6px);bottom:calc(var(--fbb,var(--fb)) + 1cqh);display:flex;align-items:center;gap:1px;color:#fff4d6;pointer-events:none;filter:drop-shadow(0 2px 1px #000a)}
.bqfl-open i{width:26px;height:38px;background:url('images/ui/beat-quest-fx/open-shield.webp') center/contain no-repeat}
.bqfl-open b{font:900 17px/1 'Arial Black','Noto Sans JP',sans-serif;color:#ffe25c;-webkit-text-stroke:4px #6d1710;paint-order:stroke}
@keyframes bqflSpin{to{transform:rotate(360deg)}}
.bqfl .shade{position:absolute;left:0;right:0;top:calc(93% - var(--up,0%));height:36%;background:var(--shade) center/100% 100% no-repeat;opacity:.55;-webkit-mask-image:linear-gradient(#000 30%,#0004);mask-image:linear-gradient(#000 30%,#0004);transform:skewX(-9deg);transform-origin:50% 0}
.bqfl .foot{position:absolute;left:calc(var(--fx) - var(--fr2)*1.2);width:calc(var(--fr2)*2.4);top:calc(var(--fy) - 3.6%);height:7.2%;border-radius:50%;background:radial-gradient(50% 50%,#0d0705f0 0 34%,#0d0705a8 62%,transparent)} /* 足のすぐ下の濃い影。伸びる影(.shade)と一緒に、土ぼこり(.dust)より上に置く。下だと、明るい粒が影を消して、敵が浮いて見える */
.bqfl .puppet{position:absolute;left:-12%;top:-12%;width:124%;height:124%;opacity:0}
.bqfl.live .puppet{opacity:1}.bqfl.live .body{visibility:hidden}.bqfl.live :is(.body,.body img){animation:none!important}
.bqfl img.glow{animation:bqflGlow 3.6s ease-in-out infinite!important}
.bqfl.rock:not(.live) img.glow{animation:bqflDrum 2.8s ease-out infinite!important}
.bqfl img.ragecrack{opacity:0;transition:opacity .8s}
.bqfl.rage img.ragecrack{opacity:1}
.bqfl.rage .body{animation-duration:1.9s}
.bqfl.rage.weak .body{animation:bqflSway 2.6s ease-in-out infinite}
.bqfl .dust{position:absolute;left:var(--dx);top:88%;width:38%;height:15%;border-radius:50%;background:radial-gradient(50% 50%,#ead9b5c4,#d9c39a66 48%,transparent);opacity:.5}
.bqfl .d1{--dx:2%;--go:-16%}.bqfl .d2{--dx:60%;--go:16%}.bqfl .d3{--dx:31%;--go:0%}
.bqfl.rock .dust{animation:bqflDust 2.8s ease-out infinite}
.bqfl:not(.rock) .dust{animation:bqflDust 3.6s ease-out infinite}
.bqfl.live .dust{animation:none!important;opacity:.32} /* 部品の面が動いている間は、粒をそちらで描くので止める */
@keyframes bqflBreath{50%{transform:scale(1.014,1.03)}}
@keyframes bqflSway{0%,100%{transform:rotate(-1.6deg)}30%{transform:rotate(1.1deg) scale(1.01,.985)}62%{transform:rotate(1.8deg)}80%{transform:rotate(-.4deg) scale(1.008,.99)}}
@keyframes bqflGlow{0%,100%{opacity:.72}50%{opacity:1}}
@keyframes bqflDrum{0%{opacity:.62}5%{opacity:1}28%{opacity:.68}38%{opacity:.95}44%{opacity:.8}50%{opacity:1}84%,100%{opacity:.62}}
@keyframes bqflDust{0%{opacity:.2;transform:scale(.72,.6)}12%{opacity:.85}60%,100%{opacity:.12;transform:translate(var(--go),-22%) scale(1.24,1.1)}}
@media(prefers-reduced-motion:reduce){.bqfl-lit,.bqfl img.spin,.bqfl .body,.bqfl .dust,.bqfl.brace,.bqfl.open,.bqfl .kamae::before{animation:none!important}.bqfl :is(.kamae,.kamae2) i{animation:none!important;opacity:.8}}
.bqfi{position:absolute;inset:0;z-index:8;overflow:hidden;container:bqfi / size;background:#0b0710;animation:bqfiOut var(--d) linear both}
.bqfi .ground{position:absolute;inset:0;animation:bqfiQuake var(--hit) linear both,bqfiLand .5s var(--hit) ease-out}
.bqfi .sky{position:absolute;inset:-3%;background:linear-gradient(#0b0710d9,#1c0f1a66 45%,#0b0710e6),var(--bq-ch2-battle-bg,url('images/ui/beat-quest-battle/battle-bg.png')) center 62%/cover no-repeat}
.bqfi .sun{position:absolute;left:50%;top:38%;width:150cqmax;height:150cqmax;margin:-75cqmax 0 0 -75cqmax;background:repeating-conic-gradient(from 5deg,#ffcf6a30 0 6deg,transparent 6deg 18deg);-webkit-mask-image:radial-gradient(closest-side,#000 6%,#0007 36%,transparent 66%);mask-image:radial-gradient(closest-side,#000 6%,#0007 36%,transparent 66%);opacity:0;animation:bqfiSun .6s var(--hit) ease-out both}
.bqfi .art{position:absolute;left:-26%;right:-26%;top:5%;height:74%;transform-origin:50% 100%;animation:bqfiWalk var(--hit) linear both}
.bqfi.whole .art{left:-8%;right:-8%} /* 横に広いボス(第20話のバルカ): ひれも尾の先も、画面の幅に入る大きさで出す */
.bqfi .art img{position:absolute!important;inset:0;width:100%!important;height:100%!important;max-width:none;object-fit:contain;object-position:center bottom}
.bqfi .art .pit{position:absolute;left:20%;right:20%;bottom:-3%;height:12%;border-radius:50%;background:radial-gradient(50% 50%,#050304e0,#05030480 55%,transparent)}
.bqfi .art .dark{filter:brightness(0);animation:bqfiHide .16s var(--hit) linear both}
.bqfi .art .lit,.bqfi.tied .art>.bqpt-sign{opacity:0;animation:bqfiShow .12s var(--hit) linear both}
.bqp-wide .bqfi.tied .bqpl{top:65%}
.bqfi .art .eyes{animation:bqfiEyes var(--d) linear both}
.bqfi .step{position:absolute;left:50%;bottom:25%;width:0;height:0;--at:.49s;--k:.6}.bqfi .step.s2{--at:1.04s;--k:.85}.bqfi .step.s3{--at:var(--hit);--k:1.25}
.bqfi .step i{position:absolute;width:calc(58cqmin*var(--k));height:calc(22cqmin*var(--k));margin:calc(-11cqmin*var(--k)) 0 0 calc(-29cqmin*var(--k));border-radius:50%;background:radial-gradient(50% 50%,#d9c39ad0,#a98f6680 45%,transparent);opacity:0;animation:bqfiDust .75s var(--at) cubic-bezier(.12,.7,.3,1) both}
.bqfi .step i:nth-child(1){--go:-62%}.bqfi .step i:nth-child(2){--go:62%}.bqfi .step i:nth-child(3){--go:0%}
.bqfi .bqpl{top:73%;--ph:min(27cqw,22cqh)}
.bqfi:not(.long){--d:1.3s;--hit:.24s}.bqfi.long{--d:2.9s;--hit:1.5s}.bqp-wide .bqfi .art{height:84%;top:-4%}.bqp-wide .bqfi .bqpl{top:62%;left:6%;right:6%;--ph:34cqh}
@keyframes bqfiOut{0%,88%{opacity:1}100%{opacity:0;visibility:hidden}}
@keyframes bqfiSun{from{opacity:0;transform:scale(.7)}to{opacity:1;transform:rotate(5deg)}}
@keyframes bqfiWalk{0%{transform:scale(.52) translateY(-6%);opacity:0}14%{opacity:1}30%{transform:scale(.56) translateY(-7%)}34%{transform:scale(.67,.62) translateY(-2%)}39%{transform:scale(.66) translateY(-4%)}66%{transform:scale(.7) translateY(-5%)}70%{transform:scale(.86,.79) translateY(0)}75%,92%{transform:scale(.84) translateY(-2%)}100%{transform:none}}
.bqfi:not(.long) .art{animation-name:bqfiJump}.bqfi:not(.long) .ground{animation-name:none,bqfiLand}@keyframes bqfiJump{from{transform:scale(.8) translateY(-3%)}}
@keyframes bqfiQuake{0%,32%{transform:none}35%{transform:translateY(1.1%)}40%,68%{transform:none}71%{transform:translateY(1.9%)}77%,100%{transform:none}}
@keyframes bqfiLand{0%{transform:none}16%{transform:translateY(2.8%)}40%{transform:translateY(-.7%)}100%{transform:none}}
@keyframes bqfiDust{0%{opacity:0;transform:scale(.3,.3)}18%{opacity:.95}100%{opacity:0;transform:translate(var(--go),-34%) scale(1.5,1.25)}}
@keyframes bqfiHide{to{opacity:0}}@keyframes bqfiShow{to{opacity:1}}@keyframes bqfiEyes{0%,18%{opacity:0}26%,100%{opacity:1}}
@media(prefers-reduced-motion:reduce){.bqfi *{animation-duration:.01s!important;animation-delay:0s!important}.bqfi :is(.sun,.step){display:none}}
`;

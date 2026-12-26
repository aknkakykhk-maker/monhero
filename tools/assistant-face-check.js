// 助手の顔アイコンが「顔が真ん中」に切り出せているかを見る。
//
// 顔アイコンは丸く切って使う場所が多い(吹き出し・マーケット・プロフィール)。
// 元絵はうさ耳や髪が高く伸びているため、キャラの上端から機械的に正方形を切ると
// 耳が枠の真ん中に来て顔が下へ押し出され、丸くしたときに顔が中心から外れる。
// 実際にその状態で公開してしまったので、ここで数値として見張る。
//
//   node tools/assistant-face-check.js
//
// 見ているものは2種類ある。
//
//   ① 頭のシルエット(全助手に共通)
//      白背景を除いた「キャラそのもの」の重心と占有率。髪型や肌の見え方に
//      左右されないので、助手が増えても同じしきい値で使える。
//      切り出しが上下左右へずれると、まっさきにここが動く。
//
//   ② 肌色の位置(助手ごと)
//      顔がどこにあるかを直接見られるが、前髪で額が隠れるかどうかで
//      「見えている肌の量と位置」が大きく変わる。みゅあは額が出ていて
//      顔の中心に肌が集まるが、ききは前髪が額を覆うため肌は頬から下に偏る。
//      そのため助手ごとに実測値(目視で確認済みの切り出し)を基準として持つ。
//      しきい値を緩めるためではなく、その助手の切り出しが動いたら気づくための基準。
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { createCanvas } = require('canvas');
const { loadAny: loadImage } = require('./image/load-any'); // 顔アイコンは劣化なしの webp(2026-12-22)

const root = path.resolve(__dirname, '..');
const web = path.join(root, 'monster-hero');
const assistantsSrc = fs.readFileSync(path.join(web, 'data/assistants.js'), 'utf8');

const ctx = {};
vm.createContext(ctx);
vm.runInContext(`${assistantsSrc}\nglobalThis.__a={ASSISTANTS,ASSISTANT_EXPRESSIONS,assistantFaceImage};`, ctx);
const { ASSISTANTS, ASSISTANT_EXPRESSIONS, assistantFaceImage } = ctx.__a;

// ---- ① 頭のシルエット(全助手に共通のしきい値) ----
// 実測: みゅあ 重心x 45〜50% y 53〜55% 占有 63〜70% ／ きき 重心x 48〜49% y 57〜58% 占有 74〜79%
const HEAD_X_RANGE = [0.42, 0.58];
const HEAD_Y_RANGE = [0.48, 0.62];
const HEAD_FILL_MIN = 0.55;      // 枠が頭で埋まっている割合(小さいと背景ばかり写している)
const isBackdrop = (r, g, b) => r > 235 && g > 235 && b > 235;  // ほぼ白は背景とみなす

// ---- ② 肌色の位置(助手ごとの基準) ----
// みゅあの値は今までどおり(直す前は 肌色率 54〜64% / 重心 x 41〜43% ・ y 55〜59% で落ちていた)。
// ききは前髪で額が隠れるため、同じ切り出しでも肌色率が低く・重心が下に出る。
// どちらも実際の顔アイコンを目視で確認したうえでの基準値。
const SKIN_RULES = {
  mua:  { centerMin: 0.65, x: [0.44, 0.60], y: [0.45, 0.62] }, // 2026-11-23 顔アイコンの差し替え(11/21 第2段)で肌の重心が1〜2%動いたので広げた。頭の位置の見張りはそのまま
  // みゅあと横並びにしたとき顔の大きさ・高さが揃って見えるよう、切り出しを
  // 引いた(headRatio/headTopSkipを調整した)ときの実測値。前髪で額が隠れる
  // ぶん肌色の重心はみゅあより下寄りに出るが、頭シルエットの重心(headCy)は
  // みゅあの53%とほぼ同じ53〜54%まで揃っている
  // 2026-11-28 r1119-153 追記5・r1125-023: 顔アイコンを全身絵からの切り出し・位置合わせ(docs/progress/assistant-art/face-align/)へ替えた。
  //   Muse の承認済み★(ももすけ・きゅうこ・えるびん・きき ツインテール)と「★とそろっている」ソラシドの今の絵を目で確かめ、その実測±3%に基準を合わせ直した(助手ナカヨシ)
  //   きき: 頭の占有 55〜65% / 肌中心 31〜38% / 重心x47〜56% / y49〜59%
  //   2026-12-24 r1223-432(社長の選択): 耳のリボンの先まで入れて引いた。実測 頭の占有 41〜46% / 肌中心 28〜34% / 重心x51〜54% / y64〜66%
  kiki: { centerMin: 0.25, x: [0.48, 0.57], y: [0.61, 0.69], fillMin: 0.38 },
  // ももすけは元絵が正方形のバストアップで、額も出ているため肌がよく見える。
  // 切り出しを合わせたときの実測は 肌中心81〜92% / 重心x48〜49% / y52〜54% で、
  // 頭シルエットの重心(y53%)はみゅあ・ききと揃っている
  //   2026-11-28 位置合わせのあと(★): 肌中心 65〜73% / 重心x47〜50% / y53〜58%、頭の占有 58〜69%
  //   2026-12-24 r1223-432: 大きい絵から耳の先まで入れて切り直した。実測 肌中心 78〜83% / 重心x49〜51% / y59〜62%
  momosuke: { centerMin: 0.75, x: [0.46, 0.54], y: [0.56, 0.65] },
  // ドラは元絵が頭だけの絵で、太い輪郭線と大きいメガネが顔の面積をかなり取る。
  // 切り出しをみゅあ・きき・ももすけと同じ「引き」にそろえたときの実測は
  // 肌中心59〜65% / 重心x49〜51% / y58〜61%、頭シルエットの占有66〜70%(他の3人は61〜71%)
  //   2026-12-24 r1223-432: 耳と、まわりの印(汗・怒り・ひらめき)まで入れて引いた。実測 頭の占有 51〜55% / 肌中心 60〜66% / 重心x50〜51% / y60〜62%
  dra: { centerMin: 0.57, x: [0.47, 0.54], y: [0.57, 0.65], fillMin: 0.48 },
  // あつ(2026-10-22)。大きい絵(768x1024・頭に王冠)から作った顔。社長が3案から選んだ A(前の引きと、寄せすぎた形の中間)。
  // 実測: 肌中心28〜41%(前髪が額にかかる)/ 重心x47〜62% / y55〜73%、頭シルエットの占有63〜75%
  // 2026-11-15 r1115-108・114: 11/14 の全身画(fullbody/atsu__<表情>.png)から作り直した。社長が選んだ案C「王冠まで入れて顔を大きめ」を、
  //   表情ごとに頭の位置と大きさを測って1枚ずつ合わせた。王冠と髪まで入れて少し引いたぶん、肌色は少なく・下寄り、頭の占有は低く出る(背景は透明)。
  //   実測: 頭の重心 x51〜55% y54〜59%・占有 49〜56% / 肌中心 8〜24%(泣き顔は手で顔が隠れる)/ 重心 x57〜64% / y70〜78%
  //   2026-12-24 r1223-432: 胸から上の大きい絵から切り直した(手が顔のそばに来る表情で、肌の重心が左右に動く)。実測 肌中心 28〜36% / 重心x44〜59% / y65〜75%、頭の占有 54〜67%
  atsu: { centerMin: 0.25, x: [0.41, 0.62], y: [0.62, 0.78], fillMin: 0.51 },
  // きゅうこ(2026-10-22)。384x512 の胸から上の絵から、社長が選んだ案B「頭ぜんぶ」で切った顔。前髪が顔に大きくかかる。
  // 実測: 肌中心22〜40% / 重心x47〜49% / y65〜67%、頭シルエットの占有74〜78%
  //   2026-11-28 位置合わせのあと(★): 肌中心 33〜60% / 重心x47〜53% / y54〜73%(泣き顔は手で顔の下が隠れる)、頭の占有 60〜68%
  //   2026-12-24 r1223-432: 実測 頭の占有 54〜69% / 肌中心 37〜56% / 重心x44〜57%(はしゃぐ顔は上げた腕の肌が入る)/ y57〜72%
  kyuko: { centerMin: 0.34, x: [0.42, 0.60], y: [0.54, 0.75], fillMin: 0.51 },
  // ソラシド(2026-10-27)。384x512 の胸から上の絵(きゅうこと同じ)から、社長が4案から選んだ C「頭と首」で切った顔。
  // 社長「センター調整はして」で、表情ごとの顔のまんなか(make-assistant-faces.js の faceCenters)を丸のまんなかに置き、
  // 社長「もうちょい下にしたい」で、そこから丸の大きさの10%下げた(3段の見本から「2 中くらい」)。
  // 実測: 肌中心38〜57%(照れ笑いは手と前髪が顔にかかる)/ 重心x47〜55% / y62〜69%、頭シルエットの占有55〜78%
  //   2026-11-28 全身絵からの切り出し(★とそろっている・直さない): 頭の占有 44〜45%(首と肩まで入れて引いた)/ 肌中心 44〜52% / 重心x50% / y59〜60%
  sorashido: { centerMin: 0.30, x: [0.40, 0.60], y: [0.55, 0.76], fillMin: 0.41 },
  // えるびん(2026-11-05)。日焼けした肌(実測 R≈180〜215 G≈115〜145 B≈75〜97・r-b≈115〜120)で、上の isSkin(明るいアニメ調の肌)では1画素も拾えない。
  //   えるびんだけ肌色の範囲を持つ(ほかの助手の測り方は変えない)。髪(R≈60)・服(黒・こげ茶)は R の下限で外れる
  //   切り方はきゅうこと同じ「頭ぜんぶ」。実測: 肌中心47〜58% / 重心x40〜60% / y57〜66%、頭シルエットの占有63〜82%
  //   2026-11-28 位置合わせのあと(★): 頭の占有 54〜68% / 肌中心 49〜57% / 重心x38〜50% / y58〜63%
  //   2026-12-24 r1223-432: 実測 頭の占有 50〜76% / 肌中心 47〜55% / 重心x38〜58% / y58〜70%
  erubin: { centerMin: 0.40, x: [0.35, 0.64], y: [0.55, 0.73], fillMin: 0.47, isSkin: (r, g, b, a) => a > 128 && r > 165 && r < 240 && g > 100 && b > 55 && r > g + 35 && g > b + 20 },
};
const SKIN_FALLBACK = { centerMin: 0.10, x: [0.35, 0.65], y: [0.40, 0.80] };
// 肌色とみなす色。アニメ調の肌は赤みが強く、青が少し低い。
// ★r-b の上限は 90 → 105 へ広げた(2026-09-17・ドラを足したとき)。
//   ドラの肌は他の3人より彩度が高いオレンジ(実測 R≈255 G≈192 B≈160 ＝ r-b≈95)で、
//   90 のままだと肌が1画素も拾えず「顔が真ん中に無い」と誤検出していた(肌中心1〜2%)。
//   広げてもみゅあ・きき・ももすけの実測値は変わらない(肌中心 75〜84% / 44〜53% / 77〜91%)。
const isSkin = (r, g, b, a) => a > 128 && r > 200 && g > 160 && b > 140 && r > b + 10 && r - b < 105;

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

const measure = async (file, skinOf = isSkin) => {
  const img = await loadImage(file);
  const W = img.width, H = img.height;
  const cv = createCanvas(W, H);
  const g = cv.getContext('2d');
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, W, H).data;
  const x0 = Math.round(W * 0.3), x1 = Math.round(W * 0.7);
  const y0 = Math.round(H * 0.3), y1 = Math.round(H * 0.7);
  let hit = 0, total = 0, sx = 0, sy = 0, count = 0;
  let hx = 0, hy = 0, head = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const skin = skinOf(d[i], d[i + 1], d[i + 2], d[i + 3]);
      if (x >= x0 && x < x1 && y >= y0 && y < y1) { total++; if (skin) hit++; }
      if (skin) { sx += x; sy += y; count++; }
      // 頭のシルエット。透明でも白でもない画素を「キャラそのもの」とみなす
      if (d[i + 3] >= 128 && !isBackdrop(d[i], d[i + 1], d[i + 2])) { hx += x; hy += y; head++; }
    }
  }
  return {
    W, H,
    center: total ? hit / total : 0,
    cx: count ? sx / count / W : 0.5,
    cy: count ? sy / count / H : 0.5,
    headCx: head ? hx / head / W : 0.5,
    headCy: head ? hy / head / H : 0.5,
    headFill: head / (W * H),
  };
};

const run = async () => {
  check('助手が1人以上いる', Array.isArray(ASSISTANTS) && ASSISTANTS.length >= 1);
  if (!ASSISTANTS.length) { process.exit(1); }
  check('みゅあの定義がある', ASSISTANTS.some(a => a.id === 'mua'));
  check('ききの定義がある', ASSISTANTS.some(a => a.id === 'kiki'));

  const pct = (v) => `${(v * 100).toFixed(0)}%`;
  const notSquare = []; // 正方形でない顔アイコン
  // 助手ごとに見る。1人でも顔が中心から外れていれば、その助手の名前つきで落とす
  for (const who of ASSISTANTS) {
    console.log(`\n[${who.name}]`);
    const skinRule = SKIN_RULES[who.id] || SKIN_FALLBACK;
    const bad = { center: [], x: [], y: [], headX: [], headY: [], fill: [] };
    let measured = 0;
    for (const e of ASSISTANT_EXPRESSIONS) {
      const rel = assistantFaceImage(who, e);
      const file = path.join(web, rel);
      if (!fs.existsSync(file)) { check(`${who.name}: ${e} の顔アイコンがある`, false, rel); continue; }
      const m = await measure(file, skinRule.isSkin || isSkin);
      measured++;
      if (m.W !== m.H) notSquare.push(`${rel}: ${m.W}x${m.H}`);
      if (m.center < skinRule.centerMin) bad.center.push(`${e}=${pct(m.center)}`);
      if (m.cx < skinRule.x[0] || m.cx > skinRule.x[1]) bad.x.push(`${e}=${pct(m.cx)}`);
      if (m.cy < skinRule.y[0] || m.cy > skinRule.y[1]) bad.y.push(`${e}=${pct(m.cy)}`);
      if (m.headCx < HEAD_X_RANGE[0] || m.headCx > HEAD_X_RANGE[1]) bad.headX.push(`${e}=${pct(m.headCx)}`);
      if (m.headCy < HEAD_Y_RANGE[0] || m.headCy > HEAD_Y_RANGE[1]) bad.headY.push(`${e}=${pct(m.headCy)}`);
      if (m.headFill < (skinRule.fillMin || HEAD_FILL_MIN)) bad.fill.push(`${e}=${pct(m.headFill)}`);
      console.log(`   ${e.padEnd(9)} 頭の重心 x ${pct(m.headCx)} y ${pct(m.headCy)} 占有 ${pct(m.headFill)}`
        + ` ／ 肌 中心 ${pct(m.center)} 重心 x ${pct(m.cx)} y ${pct(m.cy)}`);
    }
    check(`${who.name}: 表情が8種そろっている`, measured === ASSISTANT_EXPRESSIONS.length, `${measured}種`);
    // ①全助手に共通の見張り
    check(`${who.name}: 頭が左右に寄っていない`, bad.headX.length === 0, bad.headX.join(', '));
    check(`${who.name}: 頭が上下に寄っていない`, bad.headY.length === 0, bad.headY.join(', '));
    check(`${who.name}: 枠が頭で埋まっている`, bad.fill.length === 0, bad.fill.join(', '));
    // ②その助手ごとの基準
    check(`${who.name}: 真ん中に顔がある(肌色)`, bad.center.length === 0, bad.center.join(', '));
    check(`${who.name}: 顔が左右に寄っていない(肌色)`, bad.x.length === 0, bad.x.join(', '));
    check(`${who.name}: 顔が上下に寄っていない(肌色)`, bad.y.length === 0, bad.y.join(', '));
  }
  // 助手を増やしたときに基準の追加を忘れないようにする(忘れると緩い既定値で通ってしまう)
  const missingRules = ASSISTANTS.filter(a => !SKIN_RULES[a.id]).map(a => a.id);
  check('助手ごとの肌色の基準がそろっている', missingRules.length === 0, missingRules.join(', '));
  console.log('');
  // 一辺はそろえなくてよい(表示は丸の中に object-cover で入る)。2026-11-15 r1115-203: あつの顔は全身画から原画の画素のまま切るので一辺 134〜144(256 へ引き伸ばさない)
  check('顔アイコンは正方形', notSquare.length === 0, notSquare.slice(0, 5).join(', '));
  // 助手を増やしたとき、ツール側を書き換えなくても顔が作られること
  const facesTool = fs.readFileSync(path.join(root, 'tools/make-assistant-faces.js'), 'utf8');
  check('顔アイコンの作成は助手一覧から対象を決めている',
    facesTool.includes('const assistantPrefixes = ()') && facesTool.includes('ASSISTANTS.map(a => a.imagePrefix)'));
  // 切り出しの設定がツール側に残っているか(数字を直接いじって戻せなくならないように)
  const tool = fs.readFileSync(path.join(root, 'tools/make-assistant-faces.js'), 'utf8');
  check('切り出しの位置を決める設定がツールにある',
    tool.includes('const HEAD_TOP_SKIP =') && tool.includes('const HEAD_RATIO ='));
  check('横の中心は顔の高さで決めている', tool.includes('const headCenterX = (ctx, w, top, side)'));

  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
};

run().catch(e => { console.error(e); process.exit(1); });

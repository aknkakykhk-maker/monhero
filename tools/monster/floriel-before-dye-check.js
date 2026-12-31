// フロリエルの「変身前の5色」(colorsBefore)と変身後の7部位の作りを見張る(2026-12-19 社長「どっちも染色できるようにしよう」・窓口の決め 案1)。
//
//   node monster/floriel-before-dye-check.js
//
// 決め:
//  ・育てた子に colorsBefore を足す。今の colors は変身後の5色のまま(意味・名前を変えない)。mh_* のキーは増やさない
//  ・getMasuColors は今の colors を返し、変身前の色は保存されない付け方(数えない項目)で付ける
//  ・染めの部品は「変身前の絵なら付けてある変身前の色、無ければ染めない」
//  ・染色もどきは1回で片方の姿だけを染める(変身前を染めても colors には触れない)
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const dye = read('monster-hero/src/parts/15-dye-and-art.jsx');
const prog = read('monster-hero/src/parts/11-masu-progression.jsx');
const app = read('monster-hero/src/parts/60-app.jsx');
const dex = read('monster-hero/src/parts/57-screen-monster-dex.jsx');
let ng = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) ng++; };
const slice = (src, from, to) => { const a = src.indexOf(from); const b = src.indexOf(to, a + from.length); if (a < 0 || b < 0) throw new Error(`切り出せない: ${from}`); return src.slice(a, b); };

const ctx = { Array, String, Object, JSON, FLORIEL_OPEN: true, FLORIEL_BASE_IMG: 'images/monsters/floriel-base.png?v=1', FLORIEL_IMG: 'images/monsters/floriel.png?v=1' };
vm.createContext(ctx);
vm.runInContext(slice(dye, 'const MONSTER_BEFORE_ARTS =', 'const _dyedColorsOf =')
  + slice(prog, 'const _withMasuColorsBefore =', '// マスモンの個体基礎値')
  + '\nthis.__x = { getMasuColors, _dyeColorsForArt, isMonsterBeforeArt, monsterHasBeforeForm, monsterBeforeArtUrl, normalizeMasuColorsBefore };', ctx);
const x = ctx.__x;
const AFTER = ['pink@70', null, 'blue', null, 'red'];
const BEFORE = ['sky_light@60', 'purple', null, null, 'teal'];
const BEFORE_URL = 'images/monsters/floriel-base.png?v=2';
const AFTER_URL = 'images/monsters/floriel.png?v=2';

// getMasuColors
{
  const masu = { baseId: 'Floriel', colors: AFTER, colorsBefore: BEFORE };
  const got = x.getMasuColors(masu);
  check('getMasuColors は変身後の色(colors)を返す', JSON.stringify(got) === JSON.stringify(AFTER) && got.length === AFTER.length);
  check('変身前の色は付けてある(colorsBefore)', JSON.stringify(got.colorsBefore) === JSON.stringify(BEFORE));
  check('付けた変身前の色は数えない(JSON に書いても残らない・保存されない)', !Object.keys(got).includes('colorsBefore') && JSON.stringify(got) === JSON.stringify(AFTER));
  check('元の保存の配列は書き換えない', !Object.prototype.hasOwnProperty.call(AFTER, 'colorsBefore'));
  const plain = { baseId: 'Floriel', colors: AFTER };
  check('colorsBefore が無い子は今までと同じ配列をそのまま返す', x.getMasuColors(plain) === AFTER);
  check('colorsBefore が壊れている子(配列でない)も今までどおり', x.getMasuColors({ colors: AFTER, colorsBefore: 'x' }) === AFTER && x.getMasuColors({ colors: AFTER, colorsBefore: [null, 3, {}] }) === AFTER);
  check('旧セーブの単色 color も今までどおり読む', JSON.stringify(x.getMasuColors({ color: 'red' })) === '["red"]');
}
// 絵に合う色
{
  const withBefore = x.getMasuColors({ colors: AFTER, colorsBefore: BEFORE });
  check('変身前の絵なら変身前の色で染める', JSON.stringify(x._dyeColorsForArt('Floriel', BEFORE_URL, withBefore)) === JSON.stringify(BEFORE));
  check('変身後の絵なら変身後の色のまま', x._dyeColorsForArt('Floriel', AFTER_URL, withBefore) === withBefore);
  check('変身前の色が付いていなければ変身前の絵は染めない', JSON.stringify(x._dyeColorsForArt('Floriel', BEFORE_URL, AFTER)) === '[]');
  check('壊れた変身前の色は色の名前(文字列)だけ通す', JSON.stringify(x.normalizeMasuColorsBefore(['red', 3, null, '', {}])) === '["red",null,null,null,null]');
  check('ほかの種族は今までどおり(変身前の絵を持たない)', !x.monsterHasBeforeForm('Mocchi') && x._dyeColorsForArt('Mocchi', BEFORE_URL, AFTER) === AFTER);
  check('フロリエルの変身前の絵は FLORIEL_BASE_IMG', x.monsterHasBeforeForm('Floriel') && x.monsterBeforeArtUrl('Floriel') === ctx.FLORIEL_BASE_IMG);
  check('変身前の絵の表は公開の印の内側', /const MONSTER_BEFORE_ARTS = Object\.freeze\(\{\s*\.\.\.\(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN \?/.test(dye));
}
// 染めの部品がみな絵で色を選ぶ
{
  const n = (dye.match(/_dyedColorsOf\(baseId, masuColors, src\)/g) || []).length;
  check('染めた絵・顔の切り抜き・先読みは絵(src)で色を選ぶ', n === 4 && !/_dyedColorsOf\(baseId, masuColors\)/.test(dye), `${n}か所`);
  check('canvas に焼く道具も絵で色を選ぶ', dye.includes('const rawColors = _dyeColorsForArt(baseId, src, masuColors) || [];'));
  check('染色の画面の大きな絵は、変身前の絵なら色を変身前として付けて渡す', dye.includes('const stageColors = isMonsterBeforeArt(baseId, src) ? withMonsterBeforeColors([], colors) : colors;') && dye.includes('masuColors={stageColors}'));
}
// 染色もどき(保存)
{
  const use = slice(app, 'const useDyeItem = async (masuId, colors, form = \'after\') => {', '// マスモンの名前を変更する');
  check('変身前を染めると colorsBefore だけを書く(colors・旧 color に触れない)', /form === 'before' && monsterHasBeforeForm\(m\.baseId\)\) \? \{ \.\.\.m, colorsBefore: cleaned \}/.test(use));
  check('変身後は今までどおり colors を書く', use.includes(": { ...m, colors: cleaned, color: undefined });"));
  check('染色もどきは1回で1個だけ減る(どちらの姿でも同じ)', (use.match(/dye_mock: ownedItemCount\(beforeItems, 'dye_mock'\) - 1/g) || []).length === 1);
  check('保存は今の mh_masu_mons のまま(新しい mh_* のキーを足さない)', !/mh_[a-z_]*before/i.test(app + dye + prog));
  check('染色の画面は選んだ姿を useDyeItem へ渡す', app.includes('useDyeItem(masu.id, dyePreviewColors, dyeForm)'));
  check('開くたびに変身後から始める(2か所)', (app.match(/setDyeTargetForm\('after'\)/g) || []).length === 2);
}
// 変身後は7部位・変身前は5部位(2026-12-19 社長「スカートと裾が同じ色だとイメージが変わる」「服とスカートも1色だとしょぼく見える」)
{
  const hues = slice(dye, '    Floriel: [', '    ],');
  check('変身後は7部位(アストラ新案: ①髪 ②翼と耳 ③長い裾 ④ドレスの表地 ⑤ピンクの花びら ⑥包み紙 ⑦腰と靴のリボン)', (hues.match(/\{ hue:/g) || []).length === 7);
  { // 値は濃さの見直し(2026-12-22)で変わるので、部位の数だけを見る
    const row = (dye.match(/\? \{ Floriel: (\[\{ gloss:.*\]) \} : \{\}\),/) || [])[1] || '[]';
    check('光沢の表も7部位ぶん', vm.runInNewContext(row).length === 7);
  }
  check('変身前の絵は5部位(MONSTER_BEFORE_REGION_COUNT)', /MONSTER_BEFORE_REGION_COUNT = Object\.freeze\(\{\s*\.\.\.\(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN \? \{ Floriel: 5 \}/.test(dye));
  check('マスクの色は⑥水色・⑦橙まで読める', dye.includes('if (g > 200 && b > 200 && r < 80) return 5;') && dye.includes('if (r > 200 && g >= 96 && g <= 160 && b < 80) return 6;'));
  check('部位の数より大きい番号のマスクの色は染めない(5部位の子のマスクに水色・橙があっても落ちない)', dye.includes('return reg < regionDefs.length ? reg : -1;'));
  check('部位の番号は⑦まで書ける', /const DYE_REGION_LABELS = \[[^\]]*'⑦'/.test(dye));
  check('染色の画面の部位の数は絵ごと(変身前は5つ)', dye.includes('const regionCount = parts ? parts.length : dyeRegionCountForArt(baseId, src);') && app.includes('const regionCount = dyeRegionCountForArt(masu.baseId, dyeSrc);'));
  check('タブが7つ以上なら4つずつ2段', dye.includes("regionCount > 6 || (tabNames && !parts) ? `grid ${regionCount > 6 ? 'grid-cols-4' : 'grid-cols-3'} gap-1 shrink-0`"));
  const lib = read('tools/image/dye-mask-lib.js');
  check('マスクを書く道具も7色(2026-12-22 から⑧も)', lib.includes('[0, 255, 255], [255, 128, 0], [0, 128, 255]]'));
}
// モンサクも本編と同じ染色の画面で、変身後7・変身前5を染める(社長 2026-12-31 r1226-575・576)。保存は6つまでの配列に packFormColors で入れる
{
  const mm = read('monster-hero/src/parts/56-monhero-success-mm.jsx'), st = read('monster-hero/src/parts/56-monhero-success-start.jsx');
  check('モンサクは本編と同じ染色の画面を使い、2つの姿の色を1つの配列に入れる', dye.includes('const packFormColors') && mm.includes('<DyeTabbedSheet') && mm.includes('onSave(packFormColors(') && mm.includes('<MsxDyeSheet species={cur.species}') && st.includes('<MsxDyeSheet species={species}'));
}
// アストラ新案のマスク: 境目の配分を α に書いてある(2026-12-19 社長「染色はアストラ新案で決まり」)。フロリエルだけ・印の内側
{
  check('α で配分を読むのはフロリエルだけ(公開の印の内側)', /const MASK_EXACT_WEIGHTED_IDS = Object\.freeze\(\{\s*\.\.\.\(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN \? \{ Floriel: true \} : \{\}\),\s*\}\);/.test(dye));
  check('ほかの子の配信マスクは今までどおり768で色だけ読む', dye.includes('const MASK_EXACT_ANALYSIS_MAX_SIZE = 768;') && dye.includes('(weightedExact ? MASK_EXACT_WEIGHTED_MAX_SIZE : ((DYE_V2_ON && DYE_V2_MASK_SIZE_OF[baseId]) || MASK_EXACT_ANALYSIS_MAX_SIZE))'));
  const c3 = { Math };
  vm.createContext(c3);
  vm.runInContext(slice(dye, 'const _exactDyeMaskRegion =', '\n};') + '\n};\n' + slice(dye, 'const _weightedExactMaskShares =', '\n};') + '\n};\nthis.f = _weightedExactMaskShares;', c3);
  const px = (r, g, b, a) => [r, g, b, a];
  const near = (got, want) => JSON.stringify(got.map(([k, v]) => [k, Math.round(v * 1000) / 1000])) === JSON.stringify(want);
  check('α=0 は染めない', near(c3.f(px(255, 0, 0, 0), 0, 7), []));
  check('α=255 は色の部位だけ(赤=①)', near(c3.f(px(255, 0, 0, 255), 0, 7), [[0, 1]]));
  // 主=④(黄)・副=⑦・重み8 → α = 255 − ((7−1)×16 + 8) = 151
  check('部位と部位の境目: 主④・副⑦・重み8 → ④ 0.75・⑦ 0.25', near(c3.f(px(255, 255, 0, 151), 0, 7), [[3, 0.75], [6, 0.25]]));
  // 主=①・副=②・重み16 → α = 255 − (16 + 16) = 223… 副1 のとき α = 255 − (0 + w)
  check('部位と部位の境目: 主②・副①・重み16 → ② 0.5・① 0.5', near(c3.f(px(0, 255, 0, 239), 0, 7), [[1, 0.5], [0, 0.5]]));
  check('染めない所との境目: 主⑥(水色)・α=80 → ⑥ 0.5', near(c3.f(px(0, 255, 255, 80), 0, 7), [[5, 0.5]]));
  check('橙=⑦ を読む', near(c3.f(px(255, 128, 0, 255), 0, 7), [[6, 1]]));
  check('部位の数より大きい番号は染めない', near(c3.f(px(255, 128, 0, 255), 0, 5), []));

  // 原画上で確認した各部位の内側。配信PNGを本体の読み方で検査する。
  const png = fs.readFileSync(path.join(ROOT, 'monster-hero/images/monsters/floriel-base-dye-mask.PNG'));
  const key = require('crypto').createHash('sha256').update(png).digest('hex').slice(0, 12);
  check('変身前のマスクのキャッシュキー', read('monster-hero/data/images/images-ally.js').includes(`floriel-base-dye-mask.PNG?v=${key}`));
  let canvas;
  try { canvas = require('canvas'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
  if (canvas) {
    const img = new canvas.Image();
    img.src = png;
    check('変身前のマスクは原画と同じ大きさ', img.width === 1024 && img.height === 1024);
    const { getData } = require('../image/dye-mask-lib');
    const mask = getData(img, 1024, 1024, false);
    const at = (x, y) => c3.f(mask, (y * 1024 + x) * 4, 5);
    const regions = [
      [[507, 330], [349, 462], [677, 470], [372, 640], [640, 640]],
      [[357, 285], [665, 286], [139, 779], [890, 779], [806, 808]],
      [[104, 624], [325, 586], [686, 581], [923, 627]],
      [[510, 222], [476, 73], [395, 366], [628, 366]],
      [[510, 407], [509, 691], [510, 758]],
    ];
    regions.forEach((points, k) => check(`変身前の部位${k + 1}に他の色が混ざらない`, points.every(p => near(at(...p), [[k, 1]]))));
    check('両目とまつ毛は染めない', [[438, 444], [586, 445], [391, 427], [631, 427]].every(p => !at(...p).length));
    check('耳と翼の境目に両方の色を配分', Array.from({ length: 16 }, (_, i) => at(120 + i, 630))
      .some(parts => parts.length === 2 && parts.every(([k]) => k === 1 || k === 2)));
  } else console.log('SKIP: canvas がないので変身前のマスクの画素は未検査');
}
// 戦いの盤面の札だけの表示の倍率(2026-12-19 社長「フロリエルなんか小さくない？」)。フロリエルだけ・印の内側・battleArt の所だけ
// 2026-12-21 ふだんの絵(imgUrl)を変身前にしたので、倍率は変身後の絵(<id>:after)にだけ掛ける
check('戦いの札の倍率はフロリエルの変身後だけ(公開の印の内側)', /const MONSTER_BATTLE_ART_SCALE = Object\.freeze\(\{[^]*?\.\.\.\(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN \? \{ 'Floriel:after': Object\.freeze\(\{ scale: [\d.]+, tx: [-\d.]+, ty: [-\d.]+ \}\) \} : \{\}\),\s*\}\);/.test(dye));
check('戦いの札の倍率は battleArt の時だけ(図鑑・一覧は今までどおり)', dye.includes('const shownScale = (!debugMaskPlacement && battleArt && monsterBattleArtScaleOf(baseId, src)) || artScale;'));
// バトル中は変身前の姿・攻撃の動きの間だけ変身後(2026-12-20 社長)。染めた色は絵で選ばれる(変身前の絵には変身前の色)
{
  const battle = read('monster-hero/src/parts/71-screen-battle.jsx');
  check('盤面の札は攻撃中だけ変身後の絵(monsterBattleFormSrc)', battle.includes('const slotSrc = s ? monsterBattleFormSrc(s.id, s.imgUrl, isAnimating) : \'\';') && !battle.includes('src={s.imgUrl}'));
  check('姿が変わったら短く光る(formFlash・key で付け直す)', (battle.match(/key=\{slotSrc\} formFlash=\{slotHasForms\}/g) || []).length === 6 && read('monster-hero/src/parts/70-bootstrap.jsx').includes('@keyframes mhFormFlash'));
  // 2026-12-21 ふだんの絵(imgUrl)が変身前。戦い用の縮めた版は、変身前が <id>・変身後が <id>:after
  check('戦い用の縮めた版: 変身前は <id>・変身後は <id>:after', dye.includes('`${baseId}:after`') && read('monster-hero/data/images/images-ally.js').includes('"Floriel:after": "images/monster-battle/floriel-after.png'));
}
// 図鑑の色見本は図鑑の絵(変身後)にそろえる
check('図鑑の色見本の丸い絵は変身後', dex.includes('isMonsterBeforeArt(mon.id, mon.iconUrl) ? (monsterAfterArtUrl(mon.id) || mon.imgUrl || mon.iconUrl)'));

console.log(ng ? `\nNG ${ng}件` : '\nすべてOK');
process.exit(ng ? 1 : 0);

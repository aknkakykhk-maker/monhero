// 一覧(プレイヤーのモンスター・難易度)と、検査で見る表の名前を1つずつ突き合わせる共通部品(2026-12-23)。
//
// 【なぜ要るか】
// 「31種」「22段階」のような数を検査へ直接書いていたので、モンスターを1体足すたびに、中身は正しいのに検査が何本も落ちていた。
// 逆に、1体消えて別の1体が重なったときは、数が合うので気づけなかった。
// 元になる一覧と名前で比べれば、足したときは表へ入れ忘れた物だけが、名前つきで落ちる。
//
// 【使い方】
//   const { playerMonsters, compareNames } = require('../roster-lib');
//   const r = compareNames(['モンスターの一覧', playerMonsters().ids], ['適性の表', Object.keys(見たい表)], { はずす名前: '理由' });
//   check('適性の表が、モンスターの一覧と同じ顔ぶれ', r.ok, r.text);   // 落ちたとき: 「適性の表に無い: Floriel」
//
// 【決めごと】
//  ・比べる2つは、別々に書かれている表にする(同じ表から作った物どうしを比べると、必ず通ってしまう)
//  ・わざと入れていない名前は、検査の中に「名前: 理由」で書く。理由の無い名前は NG
//  ・はずした名前が表へ入ったら NG で知らせる(はずしたまま残ると、次に消えたときに気づけない)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

// プレイヤーのモンスターの一覧と、同じファイルにある通常技の名前の表(data/ally-monsters.js)
// 絵の定数は、無い名前を字で置く(ここでは名前しか見ない)
function playerMonsters() {
  const src = fs.readFileSync(path.join(ROOT, 'monster-hero/data/ally-monsters.js'), 'utf8');
  const imgNames = [...new Set(src.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(`${imgNames.map((n) => `var ${n} = '${n}';`).join('\n')}\n${src}\nglobalThis.__roster = { ALL_PLAYER_MONSTERS, HERO_ATK_NAMES };`, ctx, { filename: 'ally-monsters.js' });
  const { ALL_PLAYER_MONSTERS: monsters, HERO_ATK_NAMES: atkNames } = ctx.__roster;
  return { monsters, atkNames, ids: Object.keys(monsters) };
}

// 難易度の一覧(通常 = DIFFICULTY_SETTINGS・極限と冥界 = ALL_EXTREME_DIFFICULTIES)。並びは画面と同じ
function difficultyTable(source) {
  const from = source.indexOf('const DIFFICULTY_SETTINGS = {'), to = source.indexOf('const EXTREME_DIFFICULTY_THEMES', from);
  if (from < 0 || to <= from) throw new Error('難易度の表(DIFFICULTY_SETTINGS 〜 ALL_EXTREME_DIFFICULTIES)が見つかりません');
  const ctx = { Math, Object, console };
  vm.createContext(ctx);
  vm.runInContext(`${source.slice(from, to)}\nglobalThis.__diff = { DIFFICULTY_SETTINGS, ALL_EXTREME_DIFFICULTIES };`, ctx, { filename: 'difficulties' });
  const normal = Object.entries(ctx.__diff.DIFFICULTY_SETTINGS).map(([id, s]) => ({ id, label: s.label }));
  const extreme = ctx.__diff.ALL_EXTREME_DIFFICULTIES.filter((s) => s.available).map((s) => ({ id: s.id, label: s.label, tab: s.tab || '' }));
  return { normal, extreme, all: [...normal, ...extreme], ids: [...normal, ...extreme].map((s) => s.id) };
}

// 元になる一覧と、見たい表の名前を突き合わせる。どちらも [呼び名, 名前の並び]。exempt は「見たい表へわざと入れていない名前: 理由」
function compareNames([baseLabel, base], [actualLabel, actual], exempt = {}) {
  const want = [...base], got = [...actual], has = new Set(got), known = new Set(want);
  const missing = want.filter((n) => !has.has(n) && !Object.hasOwn(exempt, n));
  const extra = [...has].filter((n) => !known.has(n));
  const doubled = [...new Set(got.filter((n, i) => got.indexOf(n) !== i))];
  const stale = Object.keys(exempt).filter((n) => has.has(n));
  const noReason = Object.keys(exempt).filter((n) => typeof exempt[n] !== 'string' || !exempt[n].trim());
  const say = [
    !want.length && `${baseLabel}が空(読めていない)`,
    missing.length && `${actualLabel}に無い: ${missing.join(' / ')}`,
    extra.length && `${baseLabel}に無い: ${extra.join(' / ')}`,
    doubled.length && `${actualLabel}で重なっている: ${doubled.join(' / ')}`,
    stale.length && `はずす名前に残っているが、もう${actualLabel}に入っている: ${stale.join(' / ')}`,
    noReason.length && `はずす理由が無い: ${noReason.join(' / ')}`,
  ].filter(Boolean);
  const skipped = Object.keys(exempt).filter((n) => known.has(n) && !has.has(n));
  return { ok: !say.length, missing, extra, doubled, stale,
    text: say.length ? say.join('・') : `${got.length}件${skipped.length ? `(わざと入れていない: ${skipped.join(' / ')})` : ''}` };
}

module.exports = { playerMonsters, difficultyTable, compareNames };

// 撮り比べの「意図した違い」を枝の中で控える(2026-12-22 窓口・社長が写真で OK した見た目の変更を CI でも通す)。
// 控え: visual-intended.json の entries に1件ずつ { scene, size, maxRate, reason, ok }。
//   scene … compare-scenes.js の画面の id / size … 大きさの tag。1画面・1サイズずつ(全部・前方一致の書き方は無い)
//   maxRate … 違いの上限(%)。超えたら落ちる。実際の違いに対して緩すぎる値(×1.5+1 と +5 の小さい方を超える)も落ちる。
//             絵の大きさが変わった違いは控えられない
//   ok … 社長の OK の記録(台帳の番号 r1234-567)。比べる相手(main)の台帳にその行が要る。枝の台帳は見ない
//        (自分の枝に行を足して自分で通せないように・2026-12-22 窓口)
// 効くのは、その PR で足した控えだけ。比べる相手(main)の控えに同じ ok がある物は効かない(main に残った控え)。
'use strict';
const FILE = 'tools/browser/visual-intended.json';
const KEYS = ['scene', 'size', 'maxRate', 'reason', 'ok'];
const OK_REF = /^r\d{4}-\d{3}$/;
const LEDGER = 'docs/rules/PRESIDENT_DECISIONS.md';
// 台帳の行(「- 日付 [見出し] r番号 …」)の番号 → 行の頭。本文の中で昔の番号に触れただけの所は数えない
const ledgerRows = (text) => {
  const out = new Map();
  for (const m of String(text).matchAll(/^- \d{4}-\d{2}-\d{2} [^\n]{0,30}?(r\d{4}-\d{3})[^\n]{0,60}/gm)) if (!out.has(m[1])) out.set(m[1], m[0]);
  return out;
};
// 版(比べる相手の main)の台帳の行。枝の台帳は渡さない
const ledgerAt = (git, rev) => ledgerRows(readAt(git, rev, LEDGER) || '');
// 実際の違い(%)に対して書いてよい上限
const looseLimit = (rate) => Math.min(rate * 1.5 + 1, rate + 5);
// 版の中のファイル。まだ無いときだけ null。版が無い・読めないときは例外(黙って空にすると、残った控えが効いてしまう)
const readAt = (git, rev, file) => {
  git(['rev-parse', '--verify', '--quiet', `${rev}^{commit}`]);
  if (!String(git(['ls-tree', '--name-only', rev, '--', file])).trim()) return null;
  return String(git(['show', `${rev}:${file}`]));
};

const parse = (text) => {
  if (text == null || String(text).trim() === '') return [];
  const json = JSON.parse(text);
  if (!json || !Array.isArray(json.entries)) throw Error('entries が一覧ではありません');
  return json.entries;
};

// 書き方の誤り(1つでもあれば、控えは全部使わずに落とす)
const problems = (entries, sceneIds, sizeTags, inLedger) => {
  const out = [], seen = new Set();
  entries.forEach((e, i) => {
    const at = `${i + 1}件目`;
    if (!e || typeof e !== 'object' || Array.isArray(e)) { out.push(`${at}: 形が違う`); return; }
    const extra = Object.keys(e).filter((k) => !KEYS.includes(k));
    if (extra.length) out.push(`${at}: 知らない項目 ${extra.join(' ')}`);
    if (!sceneIds.includes(e.scene)) out.push(`${at}: scene「${e.scene}」は画面の一覧に無い(1画面ずつ。全部・前方一致は書けない)`);
    if (!sizeTags.includes(e.size)) out.push(`${at}: size「${e.size}」は大きさの一覧に無い(${sizeTags.join('・')})`);
    if (!(typeof e.maxRate === 'number' && e.maxRate > 0 && e.maxRate < 100)) out.push(`${at}: maxRate は 0 より大きく 100 未満の数(違いの上限 %)`);
    if (typeof e.reason !== 'string' || e.reason.trim().length < 4) out.push(`${at}: reason(何を変えたか)が無い`);
    if (!OK_REF.test(String(e.ok || ''))) out.push(`${at}: ok は社長の OK の記録(台帳の番号 r1234-567)`);
    else if (inLedger && !inLedger(e.ok)) out.push(`${at}: ok ${e.ok} の行が main の台帳に無い(台帳が main に入ってから取り込む。番号が分からなければ窓口へ)`);
    const key = `${e.scene}/${e.size}`;
    if (seen.has(key)) out.push(`${at}: ${key} が2回ある`);
    seen.add(key);
  });
  return out;
};

const effective = (headEntries, baseEntries) => {
  const used = new Set(baseEntries.map((e) => String(e && e.ok)));
  return headEntries.filter((e) => !used.has(String(e.ok)));
};
// 比べる相手にもそのまま有る控え(main に残った分)
const leftovers = (headEntries, baseEntries) => {
  const old = new Set(baseEntries.map((e) => JSON.stringify(e)));
  return headEntries.filter((e) => old.has(JSON.stringify(e)));
};

// 違いの一覧へ控えを当てる。上限の内なら intended、超えたら overLimit を付ける
const apply = (diffs, entries) => {
  for (const d of diffs) {
    const e = entries.find((x) => x.scene === d.id && x.size === d.size);
    if (!e || d.intended) continue;
    if (d.sizeChanged) d.overLimit = '絵の大きさが変わった違いは控えられない';
    else if (d.rate > e.maxRate) d.overLimit = `控えの上限 ${e.maxRate}% を超えた`;
    else if (e.maxRate > looseLimit(d.rate)) d.overLimit = `控えの上限 ${e.maxRate}% は実際の違い ${d.rate}% に対して緩すぎる(${looseLimit(d.rate).toFixed(2)}% まで)`;
    else { d.intended = `${e.reason}(${e.ok}・上限 ${e.maxRate}%)`; d.byFile = true; d.ok = e.ok; }
  }
  return diffs;
};

module.exports = { FILE, LEDGER, parse, problems, effective, leftovers, apply, ledgerRows, ledgerAt, looseLimit, readAt };

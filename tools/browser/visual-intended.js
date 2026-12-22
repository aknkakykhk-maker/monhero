// 撮り比べの「意図した違い」を枝の中で控える(2026-12-22 窓口・社長が写真で OK した見た目の変更を CI でも通す)。
// 控え: visual-intended.json の entries に1件ずつ { scene, size, maxRate, reason, ok }。
//   scene … compare-scenes.js の画面の id / size … 大きさの tag。1画面・1サイズずつ(全部・前方一致の書き方は無い)
//   maxRate … 違いの上限(%)。超えたら落ちる。絵の大きさが変わった違いは控えられない
//   ok … 社長の OK の記録(台帳の番号 r1234-567 か PR の番号 #10513)
// 効くのは、その PR で足した控えだけ。比べる相手(main)の控えに同じ ok がある物は効かない(main に残った控え)。
'use strict';
const FILE = 'tools/browser/visual-intended.json';
const KEYS = ['scene', 'size', 'maxRate', 'reason', 'ok'];
const OK_REF = /^(r\d{4}-\d{3}|#\d+)$/;

const parse = (text) => {
  if (text == null || String(text).trim() === '') return [];
  const json = JSON.parse(text);
  if (!json || !Array.isArray(json.entries)) throw Error('entries が一覧ではありません');
  return json.entries;
};

// 書き方の誤り(1つでもあれば、控えは全部使わずに落とす)
const problems = (entries, sceneIds, sizeTags) => {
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
    if (!OK_REF.test(String(e.ok || ''))) out.push(`${at}: ok は社長の OK の記録(台帳の番号 r1234-567 か PR の番号 #10513)`);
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
    else if (d.rate <= e.maxRate) { d.intended = `${e.reason}(${e.ok}・上限 ${e.maxRate}%)`; d.byFile = true; }
    else d.overLimit = `控えの上限 ${e.maxRate}% を超えた`;
  }
  return diffs;
};

module.exports = { FILE, parse, problems, effective, leftovers, apply };

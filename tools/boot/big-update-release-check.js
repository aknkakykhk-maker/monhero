#!/usr/bin/env node
// 大型アップデートの公開の印が、全部いっしょに入っているかを見る(2026-12-23 窓口・テンケンくんの指摘)。
//
//   node tools/boot/big-update-release-check.js
//
// ホームの印だけを入れると、モンサクの中が前の見た目のまま・ボタンの音が無いまま公開される。
// 印が全部切なら通る(いま)。1つでも入っていたら、ほかも全部入っていないと落ちる。
// 一覧は下の ITEMS と docs/progress/big-update-release/README.md の表(名前がそろっているかも見る)。範囲の決め: 台帳 r1222-058
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const DIRS = ['monster-hero/src/parts', 'monster-hero/data'];
// ビートの印の元は、曲のデータの共通部分(data/rhythm-mode.js はここから作る物なので読まない)
const EXTRA = ['tools/mode/song-files/common.txt'];
const DOC = 'docs/progress/big-update-release/README.md';

// flag … 「名前 = true/false」か「名前: true/false」で書いてある印。mark … 印の無い枝が入ったかを見分ける、その枝だけにある文字
const ITEMS = [
  { name: '新しいホームと全部の画面', flag: 'HOME_REFRESH_PUBLIC_RELEASE' },
  { name: 'モンサクの新しい見た目・β4・新しい助手3人', flag: 'monsucBeta4' },
  { name: 'モンヒロバトルの技の演出', flag: 'BATTLE_FX_BOOST_PUBLIC_RELEASE' },
  { name: '染色の新しい部位と濃さ', flag: 'DYE_V2_OPEN' },
  // モンヒロビートも同じ日に出す(社長 2026-12-23「全部まとめる」・窓口)
  { name: 'ビート: 難易度 SINGULARITY', flag: 'RHYTHM_SINGULARITY_RELEASE' },
  { name: 'ビート: 見やすい視点と、上がる・下がるスライド', flag: 'RHYTHM_CLEAR_VIEW_RELEASE' },
  { name: 'ビート: 演奏中の表示「刃」', flag: 'RHYTHM_HUD_LOOK_RELEASE' },
  { name: 'ビート: 演奏の光', flag: 'RHYTHM_LIGHT_RELEASE' },
  { name: 'ビート: サビと曲の終わりの光', flag: 'RHYTHM_SCENE_LIGHT_RELEASE' },
  { name: 'ボタンの音(枝 claude/ui-se-release)', mark: 'ボタンや育成の音が、新しくなりました' },
];

// 注釈の中の「名前 = true」を拾わないように、1行ずつ見て、注釈の行を飛ばし、// から後ろを外して読む
//   (/* */ をまとめて消すと、文字列の中の「/*」から先を全部消してしまうことがある)
const strip = (text) => text.split('\n').filter((l) => !/^\s*(?:\/\/|\/?\*|\{\/\*)/.test(l)).map((l) => l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1')).join('\n');
function readAll(root = ROOT) {
  return DIRS.flatMap((d) => fs.readdirSync(path.join(root, d)).filter((f) => /\.jsx?$/.test(f) && f !== 'rhythm-mode.js').map((f) => fs.readFileSync(path.join(root, d, f), 'utf8')))
    .concat(EXTRA.filter((f) => fs.existsSync(path.join(root, f))).map((f) => fs.readFileSync(path.join(root, f), 'utf8')));
}
function stateOf(item, texts) {
  if (item.mark) return texts.some((t) => t.includes(item.mark)) ? 'on' : 'none';
  const re = new RegExp(`(?:^|[^A-Za-z0-9_$])${item.flag}\\s*[:=]\\s*(true|false)\\b`);
  for (const t of texts) { if (!t.includes(item.flag)) continue; const m = re.exec(strip(t)); if (m) return m[1] === 'true' ? 'on' : 'off'; }
  return texts.some((t) => t.includes(item.flag) && strip(t).includes(item.flag)) ? 'unknown' : 'none'; // 注釈に名前があるだけなら、まだ入っていない
}
function judge(states) {
  const bad = states.filter((s) => s.state === 'unknown').map((s) => `${s.name}: 印 ${s.flag} の真偽が読めない(書き方が変わったら、この検査の読み方を直す)`);
  if (states.some((s) => s.state === 'on')) {
    for (const s of states) if (s.state === 'off') bad.push(`${s.name}: 印 ${s.flag} が切のまま`);
      else if (s.state === 'none') bad.push(`${s.name}: まだ入っていない`);
  }
  return bad;
}
module.exports = { ITEMS, stateOf, judge };

if (require.main === module) {
  let ng = 0;
  const check = (label, ok, note = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${label}${note ? ` — ${note}` : ''}`); if (!ok) ng++; };
  // 見分け方そのものの確かめ
  const flag = { name: 'x', flag: 'AAA_ON' };
  check('印の真偽を読める(注釈の中の真偽は拾わない)', stateOf(flag, ['// AAA_ON = true にすると出る\nconst AAA_ON = false;']) === 'off'
    && stateOf(flag, ['const F = { AAA_ON: true };']) === 'on' && stateOf(flag, ['']) === 'none'
    && stateOf(flag, ["const a = 'x/*y';\nconst AAA_ON = false;\nconst b = '*/';"]) === 'off');
  check('注釈に名前があるだけなら「まだ無い」・コードにあって読めないなら「読めない」', stateOf(flag, ['// AAA_ON と同じ時に入れる']) === 'none'
    && stateOf(flag, ['const AAA_ON = pick();']) === 'unknown' && stateOf(flag, ['if (AAA_ON) go();']) === 'unknown');
  check('1つだけ入れると落ちる・全部切と全部入は通る', judge([{ name: 'a', flag: 'a', state: 'on' }, { name: 'b', flag: 'b', state: 'off' }]).length === 1
    && judge([{ name: 'a', state: 'on' }, { name: 'b', state: 'none' }]).length === 1
    && !judge([{ name: 'a', state: 'off' }, { name: 'b', state: 'none' }]).length && !judge([{ name: 'a', state: 'on' }, { name: 'b', state: 'on' }]).length);
  const texts = readAll(), states = ITEMS.map((i) => ({ ...i, state: stateOf(i, texts) }));
  const word = { on: '入', off: '切', none: 'まだ main に無い', unknown: '読めない' };
  states.forEach((s) => console.log(`   ${word[s.state]}  ${s.name}${s.flag ? `(${s.flag})` : ''}`));
  const bad = judge(states);
  check('大型アップデートの印が、全部いっしょに入っている(全部切なら通る)', !bad.length, bad.join(' / '));
  const doc = fs.existsSync(path.join(ROOT, DOC)) ? fs.readFileSync(path.join(ROOT, DOC), 'utf8') : '';
  const missing = ITEMS.filter((i) => !doc.includes(i.flag || 'claude/ui-se-release')).map((i) => i.name);
  check(`手順の表(${DOC})に、全部の印が載っている`, !missing.length, missing.join('・'));
  console.log(ng ? `NG ${ng}件` : 'すべてOK');
  process.exit(ng ? 1 : 0);
}

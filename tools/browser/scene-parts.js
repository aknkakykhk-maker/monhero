#!/usr/bin/env node
// 変わった部品から、撮り比べ(visual-compare-check.js)で撮る画面を選ぶ(2026-12-24)。
//
// 撮り比べは全部の画面だと1つの大きさで8〜10分かかり、「60秒を超える検査は夜だけ」の決まりで PR では1度も回っていなかった。
// 画面を直した PR が緑のまま通り、束ねた後で初めて崩れが見つかった(#10683・#10685)。そこで、直した所が出る画面だけを PR で撮る。
//
//   対応表 tools/browser/scene-parts.json … 「画面に出ている部品 → 画面」。撮り比べが全画面を撮ったとき、React の木から読んだ物
//   選び方 変えた行 → それが入っている関数 → その関数が出る画面。表に無い関数(計算・新しい部品・窓)は、それを使っている関数へさかのぼる
//          データ(data/*.js)と絵(images/)は、その名前を使っている関数から同じようにたどる
//          ほとんどの画面に出る部品(MonsterHeroGame など)は、全部の画面を撮らずに、場所ごとの代表だけにする。残りは夜の検査が全部撮る
//
//   node tools/browser/scene-parts.js                      今の枝の変更で、どの画面が選ばれるか
//   node tools/browser/scene-parts.js --write              対応表を、さっき撮った結果(visual-compare-check.js --head-only)から作り直す
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const MAP = path.join(__dirname, 'scene-parts.json');
const { SCENES } = require('./compare-scenes');
const IDS = SCENES.map((s) => s.id);
// 場所ごとの代表。どの画面にも関わる所を直したときに撮る(1曲流すビートの演奏・結果は重いので入れない)
const TYPICAL = ['home', 'market', 'battle-classic', 'settings', 'help', 'life-top', 'beat-songs', 'monsuc-home'];
const WIDE = 0.4; // 画面のこの割合より多くに出る部品は「どこにでも出る」と見る

const readMap = () => JSON.parse(fs.readFileSync(MAP, 'utf8')).parts;

// 部品のファイルを、行の頭から始まる関数・定数ごとに切る
function declsOf(file, text) {
  const out = [];
  text.split('\n').forEach((line, i) => {
    const m = /^(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/.exec(line);
    if (m) out.push({ name: m[1], file, from: i + 1, lines: [line] });
    else if (out.length) out[out.length - 1].lines.push(line);
  });
  for (const d of out) { d.to = d.from + d.lines.length - 1; d.words = new Set(d.lines.join('\n').match(/[A-Za-z_$][\w$]*/g) || []); d.words.delete(d.name); d.text = d.lines.join('\n'); delete d.lines; }
  return out;
}
// 部品(src/parts)と、画面が読むデータ(data)の両方
function loadDecls() {
  const under = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? under(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
  return [...under('monster-hero/src/parts').filter((f) => f.endsWith('.jsx')), ...under('monster-hero/data').filter((f) => f.endsWith('.js'))]
    .flatMap((f) => declsOf(f, fs.readFileSync(path.join(ROOT, f), 'utf8')));
}

// files: 変えたファイル / hunks: run-checks.js の changedHunks(部品ごとの、変えた行の範囲と中身。新しいファイルには無い)
function scenesFor(files, hunks, { decls = loadDecls(), map = readMap() } = {}) {
  const users = new Map(), known = new Set(decls.map((d) => d.name));
  for (const d of decls) for (const w of d.words) if (known.has(w)) { if (!users.has(w)) users.set(w, new Set()); users.get(w).add(d.name); }
  const picked = new Set(), why = new Map();
  let typical = '';
  const add = (id, name) => { picked.add(id); if (!why.has(id)) why.set(id, name); };
  const wide = (n) => n > IDS.length * WIDE;
  // soft: データと絵。本体(MonsterHeroGame)も名前を持っているのがふつうなので、出る画面が分かればそこだけ、分からなければ代表を撮る
  const trace = (starts, label = starts[0], soft = false) => {
    const seen = new Set(starts), queue = [...starts], hit = new Set();
    let everywhere = false;
    while (queue.length) {
      const name = queue.shift();
      const scenes = (map[name] || []).filter((id) => IDS.includes(id));
      if (wide(scenes.length)) { everywhere = true; continue; }
      if (scenes.length) { scenes.forEach((id) => hit.add(id)); continue; }
      for (const u of users.get(name) || []) if (!seen.has(u)) { seen.add(u); queue.push(u); }
    }
    // 計算の関数などは、さかのぼると多くの画面に着く。1つの関数で広くなり過ぎたら、代表の画面だけにする
    if (wide(hit.size)) everywhere = true; else { hit.forEach((id) => add(id, label)); if (soft && hit.size) everywhere = false; }
    if (everywhere) typical = typical || label;
  };
  for (const f of files) {
    if (/^monster-hero\/(index\.html|tailwind\.css)$/.test(f)) { typical = typical || path.basename(f); continue; }
    // 絵: その絵の名前を書いている所(絵の一覧・部品)から、使っている画面へ
    if (/^monster-hero\/images\//.test(f)) {
      const base = path.basename(f);
      trace(decls.filter((d) => d.text.includes(base)).map((d) => d.name), base, true);
      continue;
    }
    if (/^monster-hero\/data\/.*\.js$/.test(f)) { trace(decls.filter((d) => d.file === f).map((d) => d.name), path.basename(f), true); continue; }
    if (!/^monster-hero\/src\/parts\/[^/]+\.jsx$/.test(f)) continue;
    const h = hunks && hunks.get(f);
    const mine = decls.filter((d) => d.file === f && (!h || h.ranges.some(([a, b]) => a <= d.to && b >= d.from)));
    for (const d of mine) trace([d.name]);
    // どこにでも出る部品の中を直したとき: 変えた行に名前のある部品の画面も見る(<HomeScreen … の渡し方を変えた、など)
    if (h) for (const m of h.text.matchAll(/<([A-Z][\w$]*)/g)) if (known.has(m[1])) trace([m[1]]);
  }
  // 足したばかりで対応表に無い画面は、どの部品と結び付くか分からないので、部品を直した PR ではいつも撮る(--write で作り直すまで)
  const mapped = new Set(Object.values(map).flat());
  if (picked.size || typical) IDS.filter((id) => !mapped.has(id)).forEach((id) => add(id, '対応表にまだ無い画面'));
  if (typical) TYPICAL.forEach((id) => add(id, `${typical}(どこにでも出る所)`));
  return { scenes: IDS.filter((id) => picked.has(id)), why };
}

// 撮り比べの結果(<版>/<大きさ>/<画面>.parts.json)から「部品 → 画面」を集める
function collect(dir) {
  const out = {};
  for (const size of fs.existsSync(dir) ? fs.readdirSync(dir) : []) for (const f of fs.readdirSync(path.join(dir, size)).filter((n) => n.endsWith('.parts.json'))) {
    const id = f.slice(0, -'.parts.json'.length);
    for (const name of JSON.parse(fs.readFileSync(path.join(dir, size, f), 'utf8'))) (out[name] = out[name] || new Set()).add(id);
  }
  return Object.fromEntries(Object.keys(out).sort().map((k) => [k, IDS.filter((id) => out[k].has(id))]));
}
// 全画面を撮った回(夜)で、対応表とのずれを数える。parts: collect() の結果
function drift(parts, map = readMap()) {
  const out = [];
  for (const [name, scenes] of Object.entries(parts)) for (const id of scenes) if (!(map[name] || []).includes(id)) out.push(`${name}→${id}`);
  return out;
}
// 前の対応表に、今回見えた分を足す。時刻や抽選で出たり出なかったりする部品(会話の印・寝顔など)は、1回の撮影に写らなくても、出る画面を消さない
//   (2026-12-26: そのまま上書きすると HomePeerTalkSign から HOME が消えた)。alive: いまのソースにある部品の名前。もう無い部品と、もう無い画面だけ外す
function merge(before, now, alive) {
  const out = {};
  for (const name of [...new Set([...Object.keys(before), ...Object.keys(now)])].sort()) {
    const scenes = IDS.filter((id) => (before[name] || []).includes(id) || (now[name] || []).includes(id));
    if ((now[name] || alive.has(name)) && scenes.length) out[name] = scenes;
  }
  return out;
}
const aliveParts = () => {
  const out = new Set(), game = path.join(ROOT, 'monster-hero'); // 部品は src/parts のほか data/ にもある(rhythm-result-replay-remount.js など)
  for (const dir of [path.join(game, 'src', 'parts'), path.join(game, 'data')]) for (const f of fs.readdirSync(dir).filter((n) => /\.jsx?$/.test(n))) {
    for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/(?:function|const|let|class)\s+([A-Z][\w$]*)/g)) out.add(m[1]);
  }
  return out;
};
const render = (parts) => `{\n "_comment": "画面に出ている部品 → 撮り比べの画面。node tools/browser/scene-parts.js --write で作り直す(手で直さない)",\n "parts": {\n${Object.entries(parts).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n }\n}\n`;

module.exports = { scenesFor, declsOf, collect, drift, merge, readMap, TYPICAL, WIDE, IDS };

if (require.main === module) {
  if (process.argv.includes('--write')) {
    const parts = collect(path.join(ROOT, 'tools', 'out', 'visual-compare', 'head'));
    const seen = new Set(Object.values(parts).flat()), lack = IDS.filter((id) => !seen.has(id));
    if (lack.length) { console.log(`NG: 部品を読めていない画面がある(書かない): ${lack.join(' ')}`); process.exit(1); }
    const before = readMap(), alive = aliveParts(), next = merge(before, parts, alive);
    const gone = Object.keys(before).filter((n) => !next[n]);
    fs.writeFileSync(MAP, render(next));
    console.log(`対応表を書きました: 部品 ${Object.keys(next).length} 個 × 画面 ${IDS.length}(足した ${drift(parts, before).length} 件${gone.length ? `・もう無い部品を外した: ${gone.join(' ')}` : ''})`);
  } else {
    const RC = require('../run-checks');
    const i = process.argv.indexOf('--base'), base = i > 0 ? process.argv[i + 1] : 'origin/main';
    const files = RC.changedFiles(base);
    const { scenes, why } = scenesFor(files, RC.changedHunks(files, base));
    console.log(`撮る画面 ${scenes.length}/${IDS.length}`);
    for (const id of scenes) console.log(`  ${id.padEnd(24)} ← ${why.get(id)}`);
  }
}

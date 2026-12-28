#!/usr/bin/env node
// 事件簿の歌つきのED(monster-hero/novel-ed/・79-xmas-novel-ed.jsx)の見張り。ブラウザは使わない。
//   ① 素材の印(XMAS_NOVEL_ED.v)が novel-ed/ の中身と合う(ずれると、端末の控えの古い絵が混ざる) ② 時間割りが指す絵・動画・書体が全部あり、使っていない物が無い
//   ③ 流す所・次の行・長さが、台本と時間割りとゲームの側で同じ ④ 曲が一覧にあり、頭のずれの分を飛ばしても長さが足りる
//   ⑤ 起動の先読みの一覧(asset-manifest.json)に、EDの素材が1つも入っていない ⑥ ブラウザの canvas の filter を使っていない(iPhone で効かない)
// 使い方: node tools/novel/xmas-novel-ed-check.js(--write で ① の印を書き直す)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { createHash } = require('crypto');
const GAME = path.resolve(__dirname, '../../monster-hero'), DIR = path.join(GAME, 'novel-ed'), PART = path.join(GAME, 'src/parts/79-xmas-novel-ed.jsx');
const read = (f) => fs.readFileSync(path.join(GAME, f), 'utf8');
const fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const walk = (d) => fs.readdirSync(path.join(DIR, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}${e.name}/`) : [`${d}${e.name}`]));
const files = walk('').sort(), h = createHash('sha256');
files.forEach((f) => h.update(f).update('\0').update(createHash('sha256').update(fs.readFileSync(path.join(DIR, f))).digest()));
const mark = h.digest('hex').slice(0, 12);
let part = fs.readFileSync(PART, 'utf8');
if (process.argv.includes('--write')) { part = part.replace(/(\n  v: ')[0-9a-f]{12}(')/, `$1${mark}$2`); fs.writeFileSync(PART, part); }
const conf = vm.runInNewContext(`(${/const XMAS_NOVEL_ED = Object\.freeze\((\{[\s\S]*?\n\})\);/.exec(part)[1]})`);
ok(conf.v === mark, `素材の印が中身と違う(${conf.v} ≠ ${mark})。node tools/novel/xmas-novel-ed-check.js --write で直す`);

const film = JSON.parse(fs.readFileSync(path.join(DIR, 'timeline.json'), 'utf8'));
const want = new Set(['film.js', 'player.js', 'player.css', 'timeline.json', 'letters/OFL.txt', film.fonts.regular, film.fonts.bold, film.climax.file, ...Object.values(film.art).map((a) => a.file)]);
want.forEach((f) => ok(files.includes(f), `時間割りが指す ${f} が無い`));
files.forEach((f) => ok(want.has(f), `使っていない ${f} が残っている`));

const box = vm.createContext({});
vm.runInContext(`${read('src/parts/79-xmas-novel-script.jsx')}\nthis.S = XMAS_NOVEL_SCRIPT;`, box);
const scene = box.S.scenes.find((s) => s.id === conf.scene), next = scene && box.S.scenes.find((s) => s.id === scene.next);
ok(scene && scene.rows[scene.rows.length - 1].id === conf.row, `${conf.row} が ${conf.scene} の最後の行でない`);
ok(film.entry.ending === conf.scene && film.entry.after === conf.row, '流す所が、時間割りとゲームで違う');
ok(next && next.rows[0].id === film.entry.next, `EDの次の行が ${film.entry.next} でない`);
ok(film.duration === conf.end, `長さが違う(${film.duration} ≠ ${conf.end})`);

const manifest = JSON.parse(read('asset-manifest.json')).files, chart = read('rhythm-charts/kanon.js');
const songMs = Number((/"durationMs":\s*(\d+)/.exec(chart) || [])[1]);
ok(chart.includes(`"src": "${conf.song}"`) && manifest[conf.song], `${conf.song} が、モンヒロビートの曲・一覧に無い`);
ok(songMs / 1000 >= conf.head + conf.end - 0.01, `曲が短い(${songMs / 1000}秒 < ${conf.head} + ${conf.end})`);
ok(!Object.keys(manifest).some((f) => f.startsWith(conf.dir)), '起動の先読みの一覧に、EDの素材が入っている');
['film.js', 'player.js'].forEach((f) => ok(!/\.filter\s*=\s*['"`]/.test(fs.readFileSync(path.join(DIR, f), 'utf8')), `${f} が canvas の filter を使っている(iPhone で効かない)`));

// 架空の道具は、名前が流れ終わった続きに、同じ速さのまとまりで流す。夜空だけの所に出す。時刻は秒、間隔は縮小前の画素。
const { roll } = film, sections = roll.tools || [], columnsOf = (s) => s.columns || [], cellsOf = (s) => columnsOf(s).flat(), toolsOf = (s) => cellsOf(s).flatMap((c) => c.tools);
const tools = sections.flatMap(toolsOf), bare = (n) => n.replace(/ (ver\. \d+\.\d+|SDK|Runtime)$/, '');
const cast = 'あつ|みゅあ|ソラシド|ワトソンくん|きき|ももすけ|えるびん|ドラ|イチーカ|もちまる|黒羽 宗一郎|白瀬 雪絵|カノン|幼いきゅうこ|幼いももすけ|ももすけの母|薬屋の主人|幼いえるびん|幼いイチーカ|イチーカの祖父|きゅうこ';
ok(roll.names.map((n) => n.name).join('|') === cast && roll.names.every((n) => !n.role && !n.tool), '名前だけの21人と順番を残す');
ok(roll.speed === film.fps && film.fps === 25, '名前と道具は1コマに1画素ずつ流す');
ok(sections.map((s) => s.heading).join('|') === 'STORY|VISUAL|SOUND|SAVE DATA' && sections.map((s) => columnsOf(s).map((c) => c.flatMap((x) => x.tools).length).join('+')).join() === '8+8,8+8,8+8,8+8', '道具の4章と行数を確認(左右の組は同じ行数)');
ok(['THIRTEENTH BELL EX', 'MIRROR CORRIDOR RT', 'LAST STRIKE GATE', 'CURSED SAVE REPAIR'].every((n) => tools.some((x) => bare(x) === n)) && tools[tools.length - 1] === 'HOMEWARD LAMP 13', '必ず残す道具と、最後の一行を確認');
ok(new Set(tools.map(bare)).size === tools.length, '道具の名前が重複している');
const scenes = [...film.memories, ...film.music, film.climax, film.epilogue, film.dedication, film.title];
sections.forEach((s, i) => {
  const group = roll.groups.findIndex(([start, end]) => start <= s.start && s.end <= end);
  ok(group >= 0 && (!i || sections[i - 1].end <= s.start), `${s.heading} が名前の区間をはみ出すか、前の章に重なる`);
  ok(scenes.every((e) => s.end <= e.start || e.end <= s.start), `${s.heading} が見せ場と重なる`);
  const names = roll.names.filter((n) => n.group === group);
  ok(names.length && names.every((n) => n.layout === s.layout && n.name !== 'きゅうこ'), `${s.heading} の配置か、きゅうこ一人の時間を確認`);
  // 名前どうしは42画素以上あけて続ける。道具の見出しは最後の名前の後。全部が同じ速さなので、この間は画面の上でも変わらない
  names.forEach((n, k) => { if (k) ok((n.center - names[k - 1].center) * roll.speed >= 42, `「${n.name}」が前の名前に近すぎる`); });
  ok((s.center - names[names.length - 1].center) * roll.speed >= 55, `${s.heading} が、最後の名前に近すぎる(名前と道具が混ざる)`);
  ok(s.start < s.center && s.center < s.end, `${s.heading} の見出しが時間外`);
  for (const c of cellsOf(s)) {
    ok(/^[A-Z][a-z]+( ([A-Z][a-z]+|and))*$/.test(c.role) && c.tools.length >= 1 && c.tools.length <= 3, `担当の表記か、道具の数を確認 ${c.role}`);
    for (const x of c.tools) ok(/^[A-Z]+( [A-Z0-9]+)+$/.test(bare(x)), `道具の表記を確認 ${x}`);
  }
});
// 「Powered by」は、舞台の後・屋根裏の場面の前。歌詞と時計の輪が無い所に出す
const pw = film.powered, lap = (e) => pw.start + pw.fadeIn < e.end && e.start < pw.end;
ok(pw && pw.end - pw.start >= 7 && pw.marks.length === 5, 'ロゴの列の長さか数を確認');
ok(!film.lyrics.some((e) => lap(e) && e.start < pw.end - 0.2) && !scenes.some((e) => lap(e)), 'ロゴの列が、歌詞か見せ場に重なる');
ok(film.atmosphere.dials.every(([start, end]) => end <= pw.start + pw.fadeIn || start >= pw.end - pw.fadeOut), 'ロゴの後ろに時計の輪が残る');
ok(pw.marks.every((m) => tools.some((x) => bare(x) === m.lines.join(' '))), 'ロゴの名前が、道具の一覧に無い');
ok(!/[®™©]/.test(JSON.stringify([sections, pw])), '商標・著作権の印を書かない');
ok(files.reduce((sum, f) => sum + fs.statSync(path.join(DIR, f)).size, 0) <= 21927382 + 1000000, 'EDの素材が公開版より1MB以上増えている');

if (fails.length) { console.log(`NG: 事件簿のED ${fails.length} 件`); fails.forEach((m) => console.log(`  - ${m}`)); process.exit(1); }
console.log(`OK: 事件簿のED(素材 ${files.length} 個・印 ${mark})`);

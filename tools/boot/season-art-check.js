#!/usr/bin/env node
// 季節のタイトル画像・ホームの背景(ハロウィン・クリスマス・お正月)が、正しい時刻に入れ替わるかを見張る(2026-12-26 r1226-127・132・136)。
//
//   node tools/boot/season-art-check.js
//
//  ① 起動の先読み(tools/site-source.html)と本体(13-bgm-and-rhythm-settings.jsx)が、同じ時刻・同じ設定・同じ画面の形なら、同じ絵を選ぶ
//     (食い違うと、読み込みの途中で絵が替わって見え、絵を2枚取りに行く)
//  ② おまかせの切り替わりの前後1分で、出る絵が決めた通り。タイトルとホームは同じ
//  ③ 始まる前の絵は選択肢に出ない。始まった後は、期間が終わっても選べて、選んだ人は選んだまま
//  ④ 選択肢に書いた絵のファイルが全部ある
//  ⑤ 縦の絵しか無い季節の絵(shapeOnly)は、横長・四角の画面ではふだんの絵になる
// どちらも、本物のコードの該当部分を切り出して時計だけ替えて動かす(写しは持たない)
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let bad = 0;
const check = (name, ok, detail) => { if (!ok) bad++; if (!ok) console.log(`  NG  ${name} — ${JSON.stringify(detail)}`); };
const cut = (s, from, to, what) => { const a = s.indexOf(from), b = s.indexOf(to, a); if (a < 0 || b < 0) { console.error(`NG: ${what} の始まりか終わりが見つかりません`); process.exit(1); } return s.slice(a, b); };

const partsDir = path.join(ROOT, 'monster-hero/src/parts');
const parts = fs.readdirSync(partsDir).filter((f) => f.endsWith('.jsx')).map((f) => fs.readFileSync(path.join(partsDir, f), 'utf8')).concat(read('monster-hero/data/rhythm-event.js'));
const timeOf = (re, what) => { for (const s of parts) { const m = s.match(re); if (m) return m[1]; } console.error(`NG: ${what} が見つかりません`); process.exit(1); };
const xmasStart = timeOf(/RAID_XMAS_START_AT = '([^']+)'/, 'RAID_XMAS_START_AT');
const xmasEnd = timeOf(/const RAID_XMAS_EVENT = Object\.freeze\(\{[\s\S]*?\bendAt: '([^']+)'/, 'RAID_XMAS_EVENT.endAt');
const halloweenEnd = timeOf(/HALLOWEEN_NIGHT_END_AT = '([^']+)'/, 'HALLOWEEN_NIGHT_END_AT');

const app = cut(read('monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'), 'const SCREEN_THEME_HALLOWEEN_UNTIL =', 'const homeArtIsWide =', '本体の絵の決まり');
const boot = cut(read('tools/site-source.html'), "  // 画面の形に合わせた絵(あるものだけ)", '  // ホーム画面から開いた iPhone では', '起動の先読み');
const clock = (now) => class extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
const appAt = (now) => vm.runInNewContext(`${app}\n;({ titleArtSrc, homeArtSrc, titleArtShapeOf, resolveTitleArt, resolveHomeArt, titleArtShownId, homeArtShownId, titleArtOptionsAt, homeArtOptionsAt, TITLE_ART_OPTIONS, HOME_ART_OPTIONS })`,
  { Date: clock(now), RAID_XMAS_START_AT: xmasStart, RAID_XMAS_EVENT: { endAt: xmasEnd }, HALLOWEEN_NIGHT_END_AT: halloweenEnd });
const bootAt = (now, saved, [w, h]) => vm.runInNewContext(`(function () {${boot}\nreturn { url, id }; })()`,
  { Date: clock(now), window: { innerWidth: w, innerHeight: h, localStorage: { getItem: () => (saved === undefined ? null : JSON.stringify(saved)) } } });

// おまかせで出る絵。[日本時間, 絵]。変えるのは、社長が期間を決め直した時だけ
const AUTO = [
  ['2026-11-01T03:59', 'halloween'], ['2026-11-01T04:00', 'classic'], ['2026-11-28T09:59', 'classic'], ['2026-11-28T10:00', 'xmas'],
  ['2026-12-31T03:59', 'xmas'], ['2026-12-31T04:00', 'classic'], ['2026-12-31T23:59', 'classic'],
  ['2027-01-01T00:00', 'newyear'], ['2027-01-08T03:59', 'newyear'], ['2027-01-08T04:00', 'classic'], ['2027-03-01T12:00', 'classic'],
];
const FROM = { xmas: '2026-11-28T10:00', newyear: '2027-01-01T00:00' };
const at = (t) => Date.parse(`${t}:00+09:00`);
const SCREENS = [[390, 844], [320, 568], [768, 1024], [1024, 1024], [1104, 884], [1024, 768], [1180, 820], [844, 390], [1366, 768]];
let pairs = 0;
for (const [t, want] of AUTO) {
  const now = at(t), a = appAt(now);
  check(`${t} おまかせのタイトル`, a.resolveTitleArt('auto') === want, a.resolveTitleArt('auto'));
  check(`${t} おまかせのホーム`, a.resolveHomeArt('auto') === want, a.resolveHomeArt('auto'));
  for (const [id, from] of Object.entries(FROM)) {
    const open = now >= at(from);
    check(`${t} タイトルの選択肢の${id}`, a.titleArtOptionsAt().some((o) => o.id === id) === open, open);
    check(`${t} ホームの選択肢の${id}`, a.homeArtOptionsAt().some((o) => o.id === id) === open, open);
    check(`${t} ${id}を選んでいる人のタイトル`, a.resolveTitleArt(id) === (open ? id : want), a.resolveTitleArt(id));
    check(`${t} ${id}を選んでいる人のホーム`, a.resolveHomeArt(id) === (open ? id : want), a.resolveHomeArt(id));
  }
  for (const saved of [undefined, null, 'auto', 'こわれた値', ...a.TITLE_ART_OPTIONS.map((o) => o.id)]) for (const s of SCREENS) {
    const b = bootAt(now, saved, s), src = a.titleArtSrc(saved, a.titleArtShapeOf(...s)); pairs++;
    check(`${t} 保存「${saved}」${s.join('×')}: 先読みと本体が同じ絵`, b.url === src && b.id === a.titleArtShownId(saved, a.titleArtShapeOf(...s)), [b.url, src]);
  }
}
const all = appAt(at('2027-01-02T00:00'));
// ⑤ shapeOnly の絵は、形に合う絵がある画面でだけ出る。無い形では、ふだんの絵(その形の絵があればそれ)
for (const [kind, options, src] of [['タイトル', all.TITLE_ART_OPTIONS, all.titleArtSrc], ['ホーム', all.HOME_ART_OPTIONS, all.homeArtSrc]]) for (const o of options.filter((x) => x.shapeOnly)) {
  const usual = options.find((x) => x.id === 'classic');
  check(`${kind}の${o.id}: 縦の画面ではこの絵`, src(o.id, 'portrait') === o.src, src(o.id, 'portrait'));
  for (const [shape, key] of [['wide', 'wideSrc'], ['square', 'squareSrc']]) check(`${kind}の${o.id}: ${shape} の画面の絵`, src(o.id, shape) === (o[key] || usual[key] || usual.src), src(o.id, shape));
}
for (const o of [...all.TITLE_ART_OPTIONS, ...all.HOME_ART_OPTIONS]) for (const f of [o.src, o.squareSrc, o.wideSrc].filter(Boolean)) check(`絵がある: ${f}`, fs.existsSync(path.join(ROOT, 'monster-hero', f)), f);
// 4:3 の横(broad)は、broadWide の絵だけ横長の絵。ホームとほかの季節の絵は四角のまま
check('4:3 の横のお正月のタイトル', all.titleArtSrc('newyear', all.titleArtShapeOf(1024, 768)) === 'data/images/title-screen-newyear-wide.jpg', all.titleArtSrc('newyear', 'broad'));
check('4:3 の横のクリスマスのタイトル', all.titleArtSrc('xmas', all.titleArtShapeOf(1024, 768)) === 'data/images/title-screen-xmas-square.jpg', all.titleArtSrc('xmas', 'broad'));
check('4:3 の横のホーム', all.homeArtSrc('newyear', 'broad') === 'data/images/home-background-newyear-square.jpg', all.homeArtSrc('newyear', 'broad'));
console.log(bad ? `\nNG: ${bad}件` : `OK: 季節の絵の切り替わり(${AUTO.length}つの時刻)。先読みと本体は ${pairs} 通りとも同じ絵`);
process.exit(bad ? 1 : 0);

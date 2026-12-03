#!/usr/bin/env node
// 事件簿(聖夜の名探偵)の立ち絵の当て方の一覧(台帳 r1126-115 追記15)。
//   誰の・どの絵(表情・ポーズ)を・どの見せ方(寄り/ふだん/引き)で出しているかを、全部の台詞について並べる。
//   node tools/novel/xmas-novel-stand-list.js            集計と、決まりに合わない所の数だけ出す(小さい出力)
//   node tools/novel/xmas-novel-stand-list.js --write    一覧(TSV)と各人物の絵の差分の一覧を docs/progress/event-xmas-2026/stand-r1126-115-15/ に書く
//   node tools/novel/xmas-novel-stand-list.js --strict   決まりに合わない所が1つでもあれば 1 で終わる(検査として使う)
// 決まりは docs/progress/event-xmas-2026/if-routes-r1126-115/CRAFT.md「9. 立ち絵の当て方」
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'docs/progress/event-xmas-2026/stand-r1126-115-15');
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
const S = ctx.S;

// 曲 → 場面の雰囲気(SCRIPT.md §5 の曲の印の逆引き)
const MOOD = {
  kaze_ga_soyogu: '日', melo_dullahan_clockwork: '不', melo_dullahan_steel_ghost: '怖', melo_dullahan_clockwork_alt: '推',
  melo_kiss_mystery: '決', melo_sad_song_short: '切', close_to_your_heart_alt: '温', senjou_no_shippuu: '戦', makutsu_no_senritsu: '屋',
  original_boss: 'ボ', silence: '無',
};
const DARK = new Set(['怖', '切', '不', 'ボ', '無']); // 明るい差分を使わない雰囲気(無音は死・暗い場面に使われる)
// 各人物の絵の差分(stand-santa/*.webp を目で見て書いた。表情 → ポーズ)
const ART = {
  atsu: { normal: '胸に手・ほほえみ', happy: '片手を大きく振る・笑う', wink: 'ウインク・虫めがね', surprise: '手のひらを上げて驚く', troubled: '頭に手・困る', angry: '腕組み・にらむ', crying: '目をぬぐう', excited: '人差し指を立てる・虫めがね' },
  myua: { normal: '両手を下げる・ほほえみ', happy: '両手を高く上げる・笑う', wink: 'ウインク・ピース', surprise: '両手でほほを押さえる', troubled: '胸の前で手・困る', angry: '腰に手・ふくれる', crying: '涙ぐむ', excited: '胸の前でこぶし・目を輝かせる' },
  sorashido: { normal: 'ノートPCを打つ', happy: 'こぶしを上げて笑う', wink: 'ウインク・ピース', surprise: '手を上げて驚く・PC', troubled: 'あごに手・PCを見る', angry: '腕組み・にらむ', crying: '眼鏡の下の涙をぬぐう', excited: 'PCの画面を指さす' },
  kiki: { normal: '箱を持つ・ほほえみ', happy: '箱を胸に笑う', wink: 'ウインク・ピース', surprise: '手を振るように開いて驚く', troubled: 'ほおに手・困る', angry: '腰に手・ふくれる', crying: '目をぬぐう', excited: 'こぶしを上げる' },
  momosuke: { normal: 'キャンディ杖・ほほえみ', happy: '目を閉じて大笑い・杖', wink: 'ウインク・杖', surprise: '目を丸く・杖', troubled: '困り顔・杖', angry: 'ふくれる', crying: '涙ぐむ', excited: '杖を振り上げる' },
  kyuko: { normal: '箱を持つ・ほほえみ', happy: '鈴を鳴らして笑う', wink: 'ウインク・箱', surprise: '鈴と箱・驚く', troubled: '箱を抱えて困る', angry: '腰に手・にらむ', crying: '涙ぐむ', excited: '鈴と箱を掲げる' },
  erubin: { normal: '箱を持つ・ほほえみ', happy: 'くまのぬいぐるみを掲げて笑う', wink: 'ウインク・箱', surprise: '箱を差し出して驚く', troubled: 'あごに手・困る', angry: '腕組み・にらむ', crying: '涙ぐむ', excited: '箱を高く掲げる' },
  dra: { _: '顔の絵だけ(8表情+眠り)。ポーズは無い' },
  ichika: { _: '全身の絵1枚(スネグーラチカ)。表情の差分なし' },
  mochimaru: { _: '全身の絵1枚(モッチー)。表情の差分なし' },
  kuroba: { _: '全身の絵1枚。表情の差分なし' },
  shirase: { _: '全身の絵1枚。表情の差分なし' },
  watson: { _: 'ノートPCの絵(SVG)' },
};
const BRIGHT = new Set(['happy', 'wink', 'excited']); // 明るい表情(手を振る・ピース・こぶし・鈴)
const FR = { close: '寄り', normal: 'ふだん', far: '引き' };

const rows = [];
S.scenes.forEach((sc) => {
  const mood = MOOD[sc.bgm] || '?';
  let prevFrame = null; let prevWho = null;
  sc.rows.forEach((r, i) => {
    if (r.t !== 'line') return;
    const who = r.n === '？？？' ? 'boss' : (r.w || '');
    if (!who) return; // 絵の無い話し手(過去編の名前だけ)
    const frame = r.f || sc.frame || 'normal';
    const src = r.f ? '行' : (sc.frame ? '場面' : '既定');
    rows.push({ scene: sc.id, chapter: sc.chapter, title: sc.title, mood, id: r.id, idx: i, who, e: r.e || 'normal', frame, src, x: r.x, prevFrame, prevWho });
    prevFrame = frame; prevWho = who;
  });
});

// ---- 決まりに合わない所(CRAFT.md 9) ----
const issues = [];
const hasArt = (w) => ART[w] && !ART[w]._;
const WARM_END = /^(END-G|END-KG1$|OUT-KG$)/; // 真グッドの結び・亡霊ルートの「おやすみ、おかあさん」(曲は切ないが、朝に温かく閉じる。明るい差分を使ってよい)
//  OUT-KG … カノンの亡霊の外側の締め(r1202-013)。重い結末のあと、画面の前の助手たちが「みんなで鍋しよ」と笑い合って閉じる。わざと明るくしている(ミハリの点検 #8584)
const byScene = new Map();
rows.forEach((r) => { if (!byScene.has(r.scene)) byScene.set(r.scene, []); byScene.get(r.scene).push(r); });
rows.forEach((r) => {
  // ① 怖い・悲しい・張りつめた場面で、明るい表情(手を振る・ピース・こぶし・鈴)
  if (!WARM_END.test(r.scene) && DARK.has(r.mood) && (hasArt(r.who) || r.who === 'dra') && BRIGHT.has(r.e)) issues.push({ k: '暗い場面で明るい絵', r });
  // ② 寄りと引きが隣りあう・寄りが2行続く(同じ会話の中で見せ方をむやみに変えない)
  if (r.prevFrame && ((r.prevFrame === 'close' && r.frame === 'far') || (r.prevFrame === 'far' && r.frame === 'close'))) issues.push({ k: '寄りと引きが隣りあう', r });
  if (r.prevFrame === 'close' && r.frame === 'close' && r.src === '行') issues.push({ k: '寄りが続く', r });
});
// ③ 場面まるごとの印(〔立ち:〕は台詞の行にだけ書く。場面の見出しに書くと会話ぜんぶがアップ/全体になる)
S.scenes.filter((s) => s.frame).forEach((s) => issues.push({ k: '場面まるごとの印', r: { scene: s.id, id: '', who: '', e: '', frame: s.frame, x: '' } }));
// ④ 1つの場面で寄りは2行まで・引きは1行まで
byScene.forEach((rs, id) => {
  const c = rs.filter((r) => r.frame === 'close').length; const f = rs.filter((r) => r.frame === 'far').length;
  if (c > 2) issues.push({ k: '寄りが多すぎる', r: { scene: id, id: '', who: '', e: '', frame: 'close', x: `${c}行` } });
  if (f > 1) issues.push({ k: '引きが多すぎる', r: { scene: id, id: '', who: '', e: '', frame: 'far', x: `${f}行` } });
});

// ---- 出力 ----
const count = (arr, f) => arr.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m; }, {});
const tally = count(issues, (i) => i.k);
if (process.argv.includes('--write')) {
  fs.mkdirSync(OUT, { recursive: true });
  const esc = (s) => String(s == null ? '' : s).replace(/[\t\n]/g, ' ');
  fs.writeFileSync(path.join(OUT, 'stand-list.tsv'), ['場面\t章\t雰囲気\t行\t人\t表情\tポーズ\t見せ方\t印の場所\t台詞',
    ...rows.map((r) => [r.scene, r.chapter, r.mood, r.id, r.who, r.e, hasArt(r.who) ? (ART[r.who][r.e] || '') : '', FR[r.frame], r.src, r.x].map(esc).join('\t'))].join('\n') + '\n');
  const md = ['# 各人物の絵の差分(事件簿の立ち絵・r1126-115 追記15)', '', '道具 `node tools/novel/xmas-novel-stand-list.js --write` が書く。使った数は全部の台詞(本編・11編・第4弾)で数えた。', ''];
  Object.keys(ART).forEach((w) => {
    const used = count(rows.filter((r) => r.who === w), (r) => r.e);
    md.push(`## ${w}`, '');
    if (ART[w]._) { md.push(`- ${ART[w]._}(台詞 ${Object.values(used).reduce((a, b) => a + b, 0)} 行)`, ''); return; }
    md.push('| 表情 | ポーズ | 使った行 |', '| --- | --- | --- |');
    Object.entries(ART[w]).forEach(([e, d]) => md.push(`| ${e}${BRIGHT.has(e) ? '(明るい)' : ''} | ${d} | ${used[e] || 0} |`));
    md.push('');
  });
  fs.writeFileSync(path.join(OUT, 'art-variants.md'), md.join('\n'));
  fs.writeFileSync(path.join(OUT, 'issues.tsv'), ['種類\t場面\t行\t人\t表情\t見せ方\t台詞', ...issues.map((i) => [i.k, i.r.scene, i.r.id, i.r.who, i.r.e, FR[i.r.frame] || '', i.r.x].map(esc).join('\t'))].join('\n') + '\n');
  console.log(`書いた: ${path.relative(ROOT, OUT)}/stand-list.tsv・art-variants.md・issues.tsv`);
}
console.log(`台詞 ${rows.length} 行(場面 ${byScene.size})  見せ方: ${Object.entries(count(rows, (r) => `${FR[r.frame]}(${r.src})`)).map(([k, v]) => `${k} ${v}`).join(' / ')}`);
console.log(`決まりに合わない所: ${issues.length}${issues.length ? `(${Object.entries(tally).map(([k, v]) => `${k} ${v}`).join(' / ')})` : ''}`);
if (process.argv.includes('--strict') && issues.length) process.exit(1);

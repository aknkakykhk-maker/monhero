// ゲーム本編で鳴る音 → 音量のつまみ(効果音・BGM・モンヒロビートの曲・タップ音)の対応表を作り、見張る。
//   node tools/audio/main-sound-map-check.js           見張る(曲線が違う・保存の読み方が違う・どのつまみにも属さない音・対応表が古い、で止まる)
//   node tools/audio/main-sound-map-check.js --write   対応表 docs/progress/main-sound-map.md を作り直す
// 2026-11-30 社長「音量システムベースは本編採用して」(台帳 r1130・事件簿の tools/novel/xmas-novel-sound-map-check.js が手本)。
// 見るもの(ソースを読むだけ。ブラウザは使わない):
//   ① 目盛りの曲線: 効果音 = (目盛り/100)^3、BGM = (目盛り/100)^4 × 0.55。0 は無音・1 はほぼ無音・100 は前と同じ・1刻みで必ず大きくなる
//   ② 保存の読み方: mh_se_volume・mh_bgm_volume はキーも 0〜100 の意味もそのまま。読むときに 0〜100 の整数へ丸める(壊れた値は既定)
//   ③ 口とつまみ: 効果音の口(seBus)・ボタンの口(uiBus)= 効果音 / 曲の口(bgmGain)・ジングル・お知らせの動画 = BGM /
//      モンヒロビートの曲の口(rhythmGain)= モンヒロビートの曲の音量(本編の BGM を掛けない独立の決まり)
//   ④ 出口へつなぐ所(14-audio.jsx): 決めた口だけ。知らない出口があれば止まる
//   ⑤ 合成の効果音(fgSe.*): 本編の音は効果音の口(seBus・響き reverb)だけへ。出口へじかに・ボタンの口・曲の口へはつながない
//      nv で始まる音は事件簿の音(事件簿の表 docs/progress/xmas-novel-sound-map.md が見る)
//   ⑥ 部品(src/parts・data/rhythm-mode.js)でじかに音を出す所: 決めた物だけ。<video> は消音か、BGM の音量に従う useVideoVolume を通す
//   新しく口・出口を足したら、ここに足して対応表を作り直す(足さないと④⑥で止まる)
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const DOC = 'docs/progress/main-sound-map.md';
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const WRITE = process.argv.includes('--write');
let ng = 0;
const check = (name, ok, extra) => { if (!ok || process.env.VERBOSE) console.log(`${ok ? 'OK' : 'NG'}: ${name}${extra !== undefined ? ` — ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`); if (!ok) ng += 1; };
const between = (src, a, b) => { const i = src.indexOf(a); const j = i >= 0 ? src.indexOf(b, i + a.length) : -1; return i >= 0 && j > i ? src.slice(i, j) : ''; };
const lineOf = (src, re) => src.split('\n').find((l) => re.test(l)) || '';
const codeOnly = (s) => s.split('\n').map((l) => (/^\s*\/\//.test(l) ? '' : l)).join('\n');

const PARTS = 'monster-hero/src/parts';
const au = read(`${PARTS}/14-audio.jsx`);
const rel = read(`${PARTS}/17-release-changelog-login-missions.jsx`);
const app = read(`${PARTS}/60-app.jsx`);
const rows = []; // { knob, out, name, what }
const add = (knob, out, name, what) => rows.push({ knob, out, name, what: what || '' });

// ① 曲線(部品の文をそのまま取り出して動かす)
let curve = null;
try {
  const src = [lineOf(au, /^\s*const MH_VOLUME_CURVE_K = /), lineOf(au, /^\s*const mhVolumeCurve = /), lineOf(au, /^\s*const _gainFromPct = /), lineOf(au, /^\s*const _bgmGain = /)].join('\n');
  curve = new Function(`${src}\nreturn { K: MH_VOLUME_CURVE_K, se: _gainFromPct, bgm: _bgmGain };`)();
} catch (e) { curve = null; }
check('① 曲線の文(MH_VOLUME_CURVE_K・mhVolumeCurve・_gainFromPct・_bgmGain)が取り出せる', !!curve);
if (curve) {
  const dB = (g) => 20 * Math.log10(g);
  check('① 効果音 3乗・BGM 4乗', curve.K.se === 3 && curve.K.bgm === 4, curve.K);
  check('① 100 は前と同じ大きさ(効果音 1・BGM 0.55)', curve.se(100) === 1 && Math.abs(curve.bgm(100) - 0.55) < 1e-12);
  check('① 0・負・読めない値は無音', [0, -5, NaN, undefined, null, 'x'].every((v) => curve.se(v) === 0 && curve.bgm(v) === 0));
  check('① 100 を超える値は 100 と同じ', curve.se(150) === 1 && curve.bgm(150) === curve.bgm(100));
  check('① 1 はほぼ無音(100 より 90dB 以上小さい)', dB(curve.se(1)) <= -90 && dB(curve.bgm(1) / curve.bgm(100)) <= -90);
  check('① 50 は前の聞こえ方と ±4dB(前: 効果音 -20dB・BGM -27.5dB)', Math.abs(dB(curve.se(50)) + 20) <= 4 && Math.abs(dB(curve.bgm(50) / curve.bgm(100)) + 27.5) <= 4);
  let up = true; for (let p = 1; p <= 100; p += 1) if (!(curve.se(p) > curve.se(p - 1) && curve.bgm(p) > curve.bgm(p - 1))) up = false;
  check('① 1刻みで目盛りを上げると必ず大きくなる', up);
}

// ② 保存の読み方
let norm = null;
try {
  const nsrc = between(rel, 'const normalizeVolumePct = ', '\n};');
  const read1 = new Function(`${nsrc}\n};\nreturn normalizeVolumePct;`)(), def = Number((rel.match(/DEFAULT_BGM_VOLUME = (\d+);/) || [])[1]);
  norm = (v) => read1(v, def);
} catch (e) { norm = null; }
check('② 保存の正規化 normalizeVolumePct が取り出せる', typeof norm === 'function');
if (norm) {
  const cases = [[undefined, 38], [null, 38], ['', 38], ['abc', 38], [{}, 38], [[5], 38], [NaN, 38], [45, 45], ['45', 45], [47.6, 48], [5, 5], [0, 0], [100, 100], [150, 100], [-3, 0]];
  const bad = cases.filter(([v, want]) => norm(v) !== want).map(([v, want]) => ({ v: String(v), got: norm(v), want }));
  check('② 0〜100 の1刻みに丸めて読む(段階の値・小数・文字の数字も)・読めない値は最初の値(曲 38)', bad.length === 0, bad);
}
// ② 一度だけの置き換え(社長「一度だけ置き換える」・PR #8431): 前の曲線で合わせた目盛り → 新しい曲線で同じ大きさの目盛り
let mig = null;
try {
  const msrc = between(rel, 'const volumeCurveMigratePct = ', '\n};');
  mig = new Function(`${msrc}\n};\nreturn volumeCurveMigratePct;`)();
} catch (e) { mig = null; }
check('② 置き換えの式 volumeCurveMigratePct が取り出せる', typeof mig === 'function');
if (mig && curve) {
  const oldSe = (p) => (p <= 0 ? 0 : Math.pow(10, (-40 + p * 0.4) / 20)), oldBgm = (p) => (p <= 0 ? 0 : Math.pow(10, (-55 + p * 0.55) / 20) * 0.55);
  const dB = (a, b) => Math.abs(20 * Math.log10(a / b));
  const far = [];
  for (let p = 1; p <= 99; p += 1) {
    if (dB(curve.se(mig(p, 'se')), oldSe(p)) > 0.6) far.push(`効果音 ${p}→${mig(p, 'se')}`);
    if (dB(curve.bgm(mig(p, 'bgm')), oldBgm(p)) > 0.8) far.push(`BGM ${p}→${mig(p, 'bgm')}`);
  }
  check('② 置き換えた目盛りは前と同じ大きさ(1刻みの丸めの差まで: 効果音 ±0.6dB・BGM ±0.8dB)', far.length === 0, far.slice(0, 5));
  check('② 0 は 0・100 は 100・読めない値は置き換えない', mig(0, 'se') === 0 && mig(100, 'bgm') === 100 && mig(null, 'se') === null && mig('x', 'bgm') === null && mig(undefined, 'se') === null);
}
const migBlock = between(app, 'if (!await storeGet(VOLUME_CURVE_MIGRATED_KEY, false, false)) {', "if (nextBgm !== null) await storeSet('mh_bgm_volume', nextBgm, false);");
check('② 置き換えは印 mh_volume_curve_migrated_v1 で一度だけ・控え mh_volume_curve_prev_v1 → 印 → 値 の順', /VOLUME_CURVE_MIGRATED_KEY = 'mh_volume_curve_migrated_v1'/.test(rel) && /VOLUME_CURVE_PREV_KEY = 'mh_volume_curve_prev_v1'/.test(rel)
  && migBlock.indexOf('storeSet(VOLUME_CURVE_PREV_KEY') >= 0 && migBlock.indexOf('storeSet(VOLUME_CURVE_PREV_KEY') < migBlock.indexOf('storeSet(VOLUME_CURVE_MIGRATED_KEY, true') && migBlock.indexOf('storeSet(VOLUME_CURVE_MIGRATED_KEY, true') < migBlock.indexOf("storeSet('mh_se_volume'"));
check('② 控えは前からあれば上書きしない', /\(await storeGet\(VOLUME_CURVE_PREV_KEY, null, false\)\) === null/.test(migBlock));
check('② 置き換えは保存値を読む前', app.indexOf('if (!await storeGet(VOLUME_CURVE_MIGRATED_KEY') >= 0 && app.indexOf('if (!await storeGet(VOLUME_CURVE_MIGRATED_KEY') < app.indexOf('const savedSeVolume = normalizeVolumePct('));
check('② 効果音・BGM の保存はキーの名前のまま(mh_se_volume・mh_bgm_volume)', /storeSet\('mh_se_volume', nv, false\)/.test(app) && /storeSet\('mh_bgm_volume', nv, false\)/.test(app));
check('② 読むときに正規化を通す(書き戻さない)', /savedSeVolume = normalizeVolumePct\(await storeGet\('mh_se_volume', DEFAULT_SE_VOLUME, false\), DEFAULT_SE_VOLUME\)/.test(app) && /savedBgmVolume = normalizeVolumePct\(await storeGet\('mh_bgm_volume', DEFAULT_BGM_VOLUME, false\), DEFAULT_BGM_VOLUME\)/.test(app));
// 2026-12-28 r1226-337: VolumeSlider は幅(max)を渡せる。渡さなければ100。渡してよいのはビートクエスト専用の音量の窓だけ(演奏の曲が、モンヒロビートの設定と同じ200まで)
{ const w = read(`${PARTS}/16-ranking-detail-and-widgets.jsx`), wide = fs.readdirSync(path.isAbsolute(PARTS) ? PARTS : path.join(ROOT, PARTS)).filter((f) => f.endsWith('.jsx') && f !== '39-beat-quest-volume.jsx' && [...read(`${PARTS}/${f}`).matchAll(/<VolumeSlider\b[^\n]*?\/>/g)].some((m) => /\bmax=/.test(m[0])));
  check('② つまみは 0〜100 の1刻み(VolumeSlider)', /const VolumeSlider = \(\{[^}]*\bmax = 100 \}\)/.test(w) && /Math\.max\(0, Math\.min\(max, Math\.round\(pct\)\)\)/.test(w) && !wide.length, wide.join(' ')); }

// ③ 口とつまみ
check('③ 効果音の口(seBus)= 効果音の目盛り(nvSeBase → _gainFromPct(seVolumePct))', /seBus = new Tone\.Gain\(nvSeBase\(\) \* nvScale\('se'\)\)/.test(au) && /nvSeBase = \(\) => \([^\n]*_gainFromPct\(seVolumePct\)\)/.test(au));
check('③ ボタンの口(uiBus)= 効果音の目盛り(60-app.jsx が seVolume を渡す。ビートクエスト専用の音量にした時だけ、その値)', /uiBus = new Tone\.Gain\(_gainFromPct\(uiSeVolumePct\)\)/.test(au) && /uiBus\.gain\.rampTo\(_gainFromPct\(pct\)/.test(au) && /Audio_\.setUiSeVolume\(\(ultraEcoSession && !cardScreenOpen\) \? 0 : bqSeOwn\)/.test(app) && /bqSeOwn = bqMixOn && bqOwn \? bqOwn\.se : seVolume,/.test(app));
check('③ 曲の口(bgmGain)= BGM の目盛り(nvBgmBase → _bgmGain(bgmVolumePct))', /nvBgmBase = \(\) => \([^\n]*_bgmGain\(bgmVolumePct\)\)/.test(au) && /bgmGain\.gain\.value = nvBgmBase\(\)/.test(au));
check('③ 効果音・BGM の目盛りは 60-app.jsx の seVolume・bgmVolume から', /Audio_\.setBgmVolume\(bgmVolume\)/.test(app) && /Audio_\.setSeVolume\(/.test(app));
const jingle = between(au, 'const playJingle = async (key) => {', '\n  };');
check('③ ジングルは曲の口(bgmGain)を通る', /source\.connect\(bgmGain\)/.test(jingle) && !/destination|masterOut|seBus/.test(jingle));
check('③ お知らせ・ヘルプの動画は BGM の目盛り(videoGain)', /const videoGain = \(\) => \(enabled && bgmVolumePct > 0 \? _gainFromPct\(bgmVolumePct\) : 0\)/.test(au));
const rhythm = between(au, 'const startRhythmTrack = async', '\n  };');
check('③ モンヒロビートの曲は独立の口(rhythmGain・本編の BGM を掛けない・上限 RHYTHM_VOLUME_MAX)', /rhythmGain\.connect\(masterOut\|\|ctx\.destination\)/.test(rhythm) && /RHYTHM_VOLUME_MAX\/100,Number\(rhythmVolumePct\)\/100/.test(rhythm) && !/bgmVolumePct|_bgmGain|bgmGain\b/.test(codeOnly(rhythm)));
const film = between(au, 'const openFilmSong = (url', '\n  };');
check('③ 事件簿のEDの曲は独立の口(filmGain)で、大きさは事件簿の「曲」の音量・音の切・上限1に従う', /const level = \(\) => \(enabled \? Math\.min\(1, nvBgmBase\(\) \* nvScale\('bgm'\) \* gain\) : 0\)/.test(film) && /filmGain\.gain\.value = level\(\)/.test(film)
  && (codeOnly(film).match(/\.connect\([^)]*\)/g) || []).join() === '.connect(masterOut)' && ['setNovelVolume', 'setBgmVolume', 'setEnabled'].every((f) => /applyFilmGain\(\)/.test((new RegExp(`const ${f} = [\\s\\S]*?\\n  (?:const|\\/\\/)`).exec(au) || [''])[0])));
const seFile = between(au, 'const playSeFileOn = async (src, fg, opts) => {', '\n  };');
// 2026-12-22 社長「お知らせの音だけ鳴らす」: 名前を1つずつ書いた表(UI_BUS_SE)の音だけは、ボタンの口 uiBus から鳴らしてよい(ビートクエストの間は効果音の口が開いているので、表の音も seBus・r1226-341)。ほかは今までどおり seBus だけ
const seOuts = codeOnly(seFile).match(/\.connect\([^)]*\)/g) || [];
check('③ 音のファイルの効果音(playSeFile)は効果音の口(seBus)。表にある音だけボタンの口(uiBus)', seOuts.length === 1 && seOuts[0] === '.connect(front ? uiBus : seBus)' && (codeOnly(seFile).match(/uiBus\b/g) || []).length === 1
  && /const ui = uiBusSe\(src, fg, opts\), front = ui && !questMix;/.test(seFile) && !/toDestination|masterOut|bgmGain/.test(codeOnly(seFile)));
check('③ ボタンの口を使えるのは、前の画面から鳴らした・表にある・裏の印(back)の無い音だけ', /const uiBusSe = \(src, fg, opts\) => !!\(fg && uiBus && UI_BUS_SE\.has\(String\(src\)\) && !\(opts && opts\.back\)\);/.test(au));
const busTable = (/const UI_BUS_SE = new Set\(\[([^\]]*)\]\.map\(\(name\) => `audio\/se-\$\{name\}\.mp3`\)\);/.exec(au) || ['', ''])[1];
const busNames = [...busTable.matchAll(/'([^']*)'/g)].map((m) => m[1]);
check('③ 表は名前を1つずつ書いてある(まとめて許す書き方・戦いの音は無い)', busNames.length >= 1 && busTable.replace(/'[^']*'|[\s,]/g, '') === '' && busNames.every((n) => /^(lf|rw|su)-[a-z0-9-]+$/.test(n)) && new Set(busNames).size === busNames.length, busNames.join(' '));
// 種類ごとの音(2026-12-22)で何行にもなったので、関数の終わりまでを見る。つなぐ先は全部 uiBus だけ
const uiTapLine = (/^  const uiTap = async[\s\S]*?^  };/m.exec(au) || [''])[0];
const uiTapOuts = uiTapLine.match(/\.connect\([^)]*\)/g) || [];
check('③ ボタンのタップ音(uiTap)はボタンの口(uiBus)だけ', uiTapOuts.length >= 1 && uiTapOuts.every((x) => x === '.connect(uiBus)') && !/seBus|toDestination|masterOut/.test(uiTapLine));
add('BGM', '曲の口 bgmGain', 'playBGM・fadeToBGM・fadeOutBGM・stopBGM・previewBGM', 'HOME・バトルなど本編の曲・設定の試し聞き');
add('BGM', '曲の口 bgmGain', 'playJingle', '勝利のジングル(曲の代わりに鳴る)');
add('BGM', '動画の音量の節(useVideoVolume)', 'videoGain', 'お知らせ・ヘルプ・モンヒロビートの紹介の動画の音(曲線は効果音と同じ 3乗・上限 1)');
add('BGM', '事件簿のEDの曲の口 filmGain', 'openFilmSong', '事件簿の歌つきのED(大きさは曲の口と同じ決まり。前の曲を下げる動きと混ざらないよう、口だけ分ける)');
add('効果音', 'ボタンの口 uiBus', 'uiTap', 'ボタンと画面の音 11種類(モンヒロビート中も効果音の目盛りに従う)');
add('効果音', '効果音の口 seBus', 'playSeFile', '音のファイルの効果音');
add('効果音', 'ボタンの口 uiBus', 'playSeFile(表 UI_BUS_SE の音だけ)', `お知らせの音 ${busNames.length}本。裏のバトルの音を消す画面でも鳴る・演奏中は鳴らない`);
add('モンヒロビートの曲(独立)', '曲の口 rhythmGain', 'startRhythmTrack', 'モンヒロビートの演奏の曲(本編の BGM の目盛りを掛けない・0〜200)');
add('モンヒロビートのタップ音(独立)', 'data/rhythm-mode.js の専用の出口', 'タップ音', 'モンヒロビートの判定のタップ音(本編の効果音の目盛りを掛けない)');
add('(つまみに属さない・診断)', 'masterOut', 'playTestTone', '設定の「音が出ないとき」の確かめ音(出口が生きているかを見るため、わざとつまみを通さない)');

// ④ 14-audio.jsx の出口
const OUTS = [
  { re: /src\.connect\(off\.destination\)/, why: '曲を軽くするための書き出し(OfflineAudioContext・聞こえない)' },
  { re: /seBus = new Tone\.Gain\([^\n]*\)\.toDestination\(\)/, why: '効果音の口' },
  { re: /uiBus = new Tone\.Gain\([^\n]*\)\.toDestination\(\)/, why: 'ボタンの口' },
  { re: /analyser\.connect\(ctx\.destination\)/, why: '音量計(素通し)' },
  { re: /bgmGain\.connect\(masterOut\)/, why: '曲の口' },
  { re: /osc\.connect\(gain\); gain\.connect\(masterOut\)/, why: '診断の確かめ音' },
  { re: /rhythmGain\.connect\(masterOut\|\|ctx\.destination\)/, why: 'モンヒロビートの曲の口' },
  { re: /filmGain\.connect\(masterOut\)/, why: '事件簿のEDの曲の口' },
  { re: /nvAmbBus = new Tone\.Gain\([^\n]*\)\.toDestination\(\)/, why: '事件簿の環境音の口' },
  { re: /nvClockBus = new Tone\.Gain\([^\n]*\)\.toDestination\(\)/, why: '事件簿の時計の口' },
];
const unknownOuts = [];
codeOnly(au).split('\n').forEach((l, i) => {
  if (!/toDestination\(\)|\.destination\b|connect\(masterOut/.test(l)) return;
  if (!OUTS.some((o) => o.re.test(l))) unknownOuts.push(`14-audio.jsx:${i + 1} ${l.trim().slice(0, 90)}`);
});
check('④ 14-audio.jsx の出口は決めた口だけ', unknownOuts.length === 0, unknownOuts);

// ⑤ 合成の効果音
const fgBlock = between(au, '  const fgSe = {', '\n  };');
const keys = [];
{ const re = /^ {4}(\w+): async/gm; let m; while ((m = re.exec(fgBlock))) keys.push({ key: m[1], at: m.index }); }
check('⑤ 合成の効果音(fgSe.*)が見つかる', keys.length >= 20, keys.length);
const badSe = [];
keys.forEach((k, i) => {
  if (/^nv/.test(k.key)) return; // 事件簿の音は事件簿の表が見る
  const body = fgBlock.slice(k.at, i + 1 < keys.length ? keys[i + 1].at : fgBlock.length);
  const outs = body.match(/\.connect\(([^)]*)\)/g) || [];
  const toBus = outs.filter((c) => /\.connect\((seBus|reverb)\)/.test(c));
  const bad = /toDestination\(|\.connect\((uiBus|bgmGain|masterOut)\)|\.destination\b/.test(body);
  if (bad || toBus.length === 0) badSe.push(k.key);
  else add('効果音', toBus.some((c) => /reverb/.test(c)) ? '効果音の口 seBus(響き reverb 経由を含む)' : '効果音の口 seBus', `se.${k.key}`, '');
});
check('⑤ 本編の合成の効果音は効果音の口(seBus・reverb)だけへつながる', badSe.length === 0, badSe);
check('⑤ 響き(reverb)は効果音の口へつながる', /reverb = new Tone\.Reverb\([^\n]*\)\.connect\(seBus\)/.test(au));
add('(事件簿の表を見る)', '事件簿の口', 'fgSe.nv*・nvAmbient・素材庫の音', `事件簿の中の音は事件簿の音量(docs/progress/xmas-novel-sound-map.md)。合成の音 ${keys.filter((k) => /^nv/.test(k.key)).length} 個`);

// ⑥ 部品でじかに音を出す所
const DIRECT_OK = [
  { f: '29-rhythm-screens.jsx', re: /window\.AudioContext\|\|window\.webkitAudioContext/, why: '動画の音量の節を作る(useVideoVolume)' },
  { f: '29-rhythm-screens.jsx', re: /gn\.connect\(ctx\.destination\)/, why: '動画の音量の節(BGM の目盛り = videoGain)' },
  { f: '79-xmas-novel-se.jsx', re: /out \|\| ctx\.destination/, why: '事件簿の素材庫(事件簿の表が見る)' },
];
const direct = [];
fs.readdirSync(path.join(ROOT, PARTS)).filter((f) => /\.jsx$/.test(f) && f !== '14-audio.jsx').forEach((f) => {
  const src = codeOnly(read(`${PARTS}/${f}`));
  src.split('\n').forEach((l, i) => {
    if (!/AudioContext\b|toDestination\(|\.connect\([^)]*destination\b|ctx\.destination\b|new Audio\(/.test(l)) return;
    if (DIRECT_OK.some((o) => o.f === f && o.re.test(l))) return;
    direct.push(`${f}:${i + 1} ${l.trim().slice(0, 90)}`);
  });
  const videos = src.match(/<video\b[^>]*>/g) || [];
  videos.forEach((v) => {
    if (/\bmuted\b/.test(v) && !/muted=\{!/.test(v)) return; // ずっと消音
    if (/\{\.\.\.props\}/.test(v) && /muted: true/.test(src)) return; // 中身の props で消音
    if (/useVideoVolume\(/.test(src)) return; // BGM の目盛りに従う
    direct.push(`${f} <video> が消音でも useVideoVolume でもない: ${v.slice(0, 80)}`);
  });
});
check('⑥ 部品でじかに音を出す所は決めた物だけ(動画は消音か useVideoVolume)', direct.length === 0, direct);
{
  const rm = codeOnly(read('monster-hero/data/rhythm-mode.js'));
  const outs = (rm.match(/\.connect\((audio|off)\.destination\)|outNode=audio\.destination/g) || []).length;
  // タップ音の出口(outNode・歪みの節 post)と、タップ音を作る書き出し(OfflineAudioContext)だけ。増えたら確かめてここを直す
  check('⑥ モンヒロビートのタップ音の出口は決めた数だけ(data/rhythm-mode.js)', outs === 5, outs);
  check('⑥ モンヒロビートのタップ音は全体の消音(音がオフ)に従う', /rhythmAudioGloballyEnabled/.test(rm));
}

// 対応表
const KNOB_ORDER = ['効果音', 'BGM', 'モンヒロビートの曲(独立)', 'モンヒロビートのタップ音(独立)', '(事件簿の表を見る)', '(つまみに属さない・診断)'];
const doc = [
  '# ゲーム本編の音 → 音量のつまみの対応表',
  '',
  '<!-- tools/audio/main-sound-map-check.js --write で作る。手で直さない -->',
  '',
  '2026-11-30 社長「音量システムベースは本編採用して」(台帳 r1130)。事件簿の音量の仕組み(1刻み・聞こえ方の曲線・音→つまみの対応表・つまみに属さない音を止める検査)を本編にも入れた。',
  '',
  '## 目盛りと聞こえ方',
  '',
  '| つまみ | 保存 | 目盛り | 大きさ | 1 | 30(既定) | 50 | 100 |',
  '| --- | --- | --- | --- | --- | --- | --- | --- |',
];
if (curve) {
  const dB = (g) => (g <= 0 ? '無音' : `${(20 * Math.log10(g)).toFixed(1)}dB`);
  doc.push(`| 効果音 | mh_se_volume | 0〜100 の1刻み | (目盛り/100)^3 | ${dB(curve.se(1))} | ${dB(curve.se(30))} | ${dB(curve.se(50))} | ${dB(curve.se(100))} |`);
  doc.push(`| BGM | mh_bgm_volume | 0〜100 の1刻み | (目盛り/100)^4 × 0.55 | ${dB(curve.bgm(1) / 0.55)} | ${dB(curve.bgm(30) / 0.55)} | ${dB(curve.bgm(50) / 0.55)} | ${dB(1)}(×0.55) |`);
}
doc.push('', '- 保存のキーの名前も 0〜100 の意味も変えない。小数・文字の数字は 0〜100 の整数へ丸めて読む。読めない値は最初の値(効果音 34・曲 38)',
  '- 更新のあと最初に開いたときに一度だけ、前の曲線で合わせた値を新しい曲線で同じ大きさの目盛りへ置き換える(例: 30 → 効果音 34・BGM 33)。印 mh_volume_curve_migrated_v1・前の値の控え mh_volume_curve_prev_v1',
  '- 事件簿の音量(mh_xmas_novel_volume_v1)は置き換えない(前の目盛りで合わせた値と見分けられない。既定 100 はどちらも同じ大きさ)',
  '- モンヒロビートの曲(0〜200)とタップ音は、本編の音量と独立の決まり(docs/spec/RHYTHM_MODE.md「音量の独立性」)なので曲線は前のまま。判定のずれ(音の遅れの補正)にも触らない',
  '- 事件簿の中は事件簿の音量の別枠(土台はゲームの 100 の大きさ)。100 の大きさは変わらないので事件簿の聞こえ方はそのまま',
  '', '## 音 → つまみ', '', '| つまみ | 口 | 音 | 何の音 |', '| --- | --- | --- | --- |');
KNOB_ORDER.forEach((k) => rows.filter((r) => r.knob === k).forEach((r) => doc.push(`| ${r.knob} | ${r.out} | ${r.name} | ${r.what} |`)));
const out = doc.join('\n') + '\n';
if (WRITE) { fs.writeFileSync(path.join(ROOT, DOC), out); console.log(`書きました: ${DOC}(${rows.length} 行)`); }
else check(`対応表 ${DOC} が最新(--write で作り直す)`, fs.existsSync(path.join(ROOT, DOC)) && read(DOC) === out);
const unknownKnob = rows.filter((r) => !KNOB_ORDER.includes(r.knob));
check('どの音も決めたつまみに属する', unknownKnob.length === 0, unknownKnob.map((r) => r.name));
console.log(ng ? `NG ${ng} 件` : `OK: 本編の音 ${rows.length} 個が、どれも決めたつまみに属している`);
process.exit(ng ? 1 : 0);

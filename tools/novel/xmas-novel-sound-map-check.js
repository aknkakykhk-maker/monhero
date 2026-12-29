// 事件簿(モンヒロ事件簿)で鳴る音 → 事件簿の音量のつまみ(曲・効果音・環境音・時計)の対応表を作り、見張る。
//   node tools/novel/xmas-novel-sound-map-check.js           見張る(対応表が古い・どのつまみにも属さない音・二重に掛かる音があれば止まる)
//   node tools/novel/xmas-novel-sound-map-check.js --write   対応表 docs/progress/xmas-novel-sound-map.md を作り直す
// 2026-11-29 社長「どの音がどれに対応してるかちゃんとしっかりやって」。
// 見るもの(ソースを読むだけ。ブラウザは使わない):
//   ① 口: 曲の口(bgmGain)・効果音の口(seBus)・環境音の口・時計の口に、事件簿の倍率がちょうど1回ずつ掛かる(二重に掛からない)
//   ② 事件簿が借りる合成の効果音(14-audio.jsx の fgSe.*): 1つの口(効果音か時計)だけへつながる。出口へじかに・ボタンの口・曲の口へはつながない
//   ③ 素材庫の合成の音(79-xmas-novel-se.jsx の S.*): 口は xmasNovelLibBusOf だけで決める(時計 = XMAS_NOVEL_LIB_CLOCK_IDS・ほかは効果音)
//   ④ 音のファイル(se-xmas-*.mp3・笑い声): 効果音の口だけ
//   ⑤ 環境音の層(nvAmbient): 柱時計(clock)は時計の口、ほかは環境音の口
//   ⑥ 事件簿の部品(79-*.jsx)が使う Audio_ の入口は決めた物だけ。じかに鳴らす(AudioContext・new Audio・出口へつなぐ)所が無い
//   新しく音の入口を足したら、ここに足して対応表を作り直す(足さないと⑥で止まる)
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const DOC = 'docs/progress/xmas-novel-sound-map.md';
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const WRITE = process.argv.includes('--write');
let ng = 0;
const check = (name, ok, extra) => { if (!ok || process.env.VERBOSE) console.log(`${ok ? 'OK' : 'NG'}: ${name}${extra !== undefined ? ` — ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`); if (!ok) ng += 1; };
const between = (src, a, b) => { const i = src.indexOf(a); const j = i >= 0 ? src.indexOf(b, i + a.length) : -1; return i >= 0 && j > i ? src.slice(i, j) : ''; };
const code = (s) => s.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');

const au = read('monster-hero/src/parts/14-audio.jsx');
const seJs = read('monster-hero/src/parts/79-xmas-novel-se.jsx');
const novelFiles = fs.readdirSync(path.join(ROOT, 'monster-hero/src/parts')).filter((f) => /^79-(screen-xmas-novel|xmas-novel-)/.test(f)).map((f) => `monster-hero/src/parts/${f}`);
const novelSrc = novelFiles.map((f) => ({ f, s: read(f) }));
const app = read('monster-hero/src/parts/60-app.jsx');
const KNOBS = ['曲', '効果音', '環境音', '時計'];
const rows = []; // { knob, kind, name, what }
const add = (knob, kind, name, what) => rows.push({ knob, kind, name, what: what || '' });

// ① 口と倍率
const applyBuses = between(au, 'const nvApplyBuses = () => {', '\n  };');
check('① 効果音の口 = 土台 × 効果音の倍率', /seBus\.gain\.rampTo\(base \* nvScale\('se'\)/.test(applyBuses));
// 環境音の土台(ambBase)。式をそのまま動かして、ふだんと事件簿の間は効果音と同じ土台(nvSeBase)・ビートクエスト専用の音量(questAmbPct)がある間だけ、その目盛りになる事を見る(2026-12-29 r1226-414。前の、ビートクエストの環境音だけの別の曲線はやめた)
const ambLine = (au.match(/const ambBase = \(\) => [^\n]*;/) || [''])[0];
const ambBaseOf = (novel, own = null) => { try { return Function('nvVol', 'nvSeBase', '_gainFromPct', 'questAmbPct', `${ambLine} return ambBase();`)(novel, () => 0.777, (p) => Math.pow(p / 100, 3), own); } catch (e) { return NaN; } };
check('① 事件簿の間の環境音の土台は、効果音と同じ土台(ビートクエスト専用の音量が残っていても)', ambBaseOf({ amb: 1 }) === 0.777 && ambBaseOf({ amb: 1 }, 80) === 0.777);
check('① ビートクエスト専用の環境音の目盛りは、専用の音量がある間だけ、効果音と同じ3乗で効く(0 は無音)', Math.abs(ambBaseOf(null, 80) - 0.8 ** 3) < 1e-9 && ambBaseOf(null, 0) === 0);
check('① ふだんの環境音の土台は、効果音と同じ土台。別の曲線は無い', ambBaseOf(null) === 0.777 && !/ambSoft/.test(au) && (au.match(/questAmbPct = /g) || []).length === 2);
check('① 環境音の口 = 土台 × 環境音の倍率', /nvAmbBus\.gain\.rampTo\(ambBase\(\) \* nvScale\('amb'\)/.test(applyBuses));
check('① 時計の口 = 土台 × 時計の倍率', /nvClockBus\.gain\.rampTo\(base \* nvScale\('clock'\)/.test(applyBuses));
const busOf = between(au, 'const nvBusOf = (k) => {', '\n  };');
check('① 環境音の口・時計の口は出口へじかに(効果音の口を通さない=二重に掛からない)', /nvAmbBus = new Tone\.Gain\(ambBase\(\) \* nvScale\('amb'\)\)\.toDestination\(\)/.test(busOf) && /nvClockBus = new Tone\.Gain\([^)]*nvScale\('clock'\)\)\.toDestination\(\)/.test(busOf));
// 曲と効果音の土台・曲の大きさの式も、そのまま動かして見る。mix … ビートクエスト専用の音量(14-audio.jsx の questMix)/ hit … 技が当たる間(技を選ぶ画面ではない)
const questSrc = au.slice(au.indexOf('  const QUEST_BGM_MAX = '), au.indexOf('\n', au.indexOf('  const nvSeBase = () =>'))).replace('let questMix = null, questChoosing = false;', '');
const trackGainSrc = au.slice(au.indexOf('  const applyTrackGain = track =>'), au.indexOf('  // 鳴っている曲の大きさを、なめらかに')), sceneSrc = (au.match(/const sceneGain = track => [^\n]*;/) || [''])[0];
const songOf = (mix, novel, pct, id, { choosing = false, scale = 1 } = {}) => { const g = { gain: { value: null, cancelScheduledValues() {} } }; try {
  const base = Function('bgmGain', 'questMix', 'questChoosing', 'nvVol', 'bgmVolumePct', 'seVolumePct', '_bgmGain', '_gainFromPct', 'resolveTrack', 'currentKey', 'safeTrackGain', 'nvScale', 'sceneTune', 'nvApplyBuses', 'track', `let bgmLowering; ${questSrc}\n${sceneSrc}\n${trackGainSrc}\n applyTrackGain(track); return [nvBgmBase(), nvSeBase()];`)(g, mix, choosing, novel, pct, pct, (p) => 0.55 * (Math.min(100, p) / 100) ** 4, (p) => (Math.min(100, p) / 100) ** 3, () => ({ id }), id, () => 1, () => scale, () => null, () => {}, { id });
  return { base, song: g.gain.value }; } catch (e) { return { base: [NaN, NaN], song: NaN }; } };
check('① 曲の口 = 土台 × 曲の倍率(曲を替えたとき・作ったとき)', /nvBgmBase\(\) \* safeTrackGain\(track\) \* nvScale\('bgm'\)/.test(trackGainSrc) && /bgmGain\.gain\.value = nvBgmBase\(\) \* nvScale\('bgm'\)/.test(au));
const near = (a, b) => Math.abs(a - b) < 1e-9, plain = (p) => [0.55 * (p / 100) ** 4, (p / 100) ** 3], mixT = { songs: { battle: 5 }, own: { bgm: 34, amb: 34 } }, isBase = (r, w) => near(r.base[0], w[0]) && near(r.base[1], w[1]);
check('① 表に無い曲・表が無い時・事件簿の間の曲の大きさは、土台 × 倍率のまま', near(songOf(null, null, 34, 'x', { scale: 0.5 }).song, plain(34)[0] * 0.5) && near(songOf(null, null, 34, 'battle').song, plain(34)[0]) && near(songOf(mixT, null, 34, 'x').song, plain(34)[0]) && near(songOf(mixT, { bgm: 1 }, 34, 'battle', { scale: 0.5 }).song, 0.275));
check('① 事件簿の間の土台は、ビートクエスト専用の音量があっても、ゲームの音量100と同じ', isBase(songOf(mixT, { bgm: 1 }, 34, 'battle'), [0.55, 1]) && isBase(songOf(null, { bgm: 1 }, 34, 'x'), [0.55, 1]) && isBase(songOf(mixT, { bgm: 1 }, 0, 'battle'), [0, 0]));
check('① ふだんの土台は本編の曲線のまま。ビートクエスト専用の音量でも、100までは同じ曲線(0 は無音)', [34, 60, 100].every((p) => isBase(songOf(null, null, p, 'x'), plain(p)) && isBase(songOf(mixT, null, p, 'x'), plain(p))) && isBase(songOf(mixT, null, 0, 'x'), [0, 0]) && (au.match(/questMix = /g) || []).length === 2);
check('① 専用の曲の100より上は、いちばん上で 0.65(技を選ぶ間の戦いの曲は、そろえる分まで)', near(songOf(mixT, null, 120, 'x').song, 0.65) && near(songOf(mixT, null, 120, 'battle', { choosing: true }).song, 10 ** (5 / 20)));
check('① 効果音の口を作るときも倍率を掛ける', /seBus = new Tone\.Gain\(nvSeBase\(\) \* nvScale\('se'\)\)\.toDestination\(\)/.test(au));
add('曲', '曲', 'playBGM・fadeToBGM・fadeOutBGM・stopBGM', '場面の曲(曲の口 bgmGain)');
add('曲', '曲', 'openFilmSong', '歌つきのEDの曲(口は filmGain。大きさの決まりは曲の口と同じ・tools/audio/main-sound-map-check.js が見る)');

// ② 合成の効果音(fgSe.*)
const fgBlock = between(au, '  const fgSe = {', '\n  };');
const fgKeys = [];
{ const re = /^ {4}(\w+): async/gm; let m; while ((m = re.exec(fgBlock))) fgKeys.push({ key: m[1], at: m.index }); }
const fgBody = (i) => fgBlock.slice(fgKeys[i].at, i + 1 < fgKeys.length ? fgKeys[i + 1].at : fgBlock.length);
const allNovel = novelSrc.map((x) => x.s).join('\n');
const tapLine = app.split('\n').find((l) => /closest\('\[data-xmas-novel\]'\)/.test(l) && /fgSe\./.test(l)) || '';
check('② 事件簿の中のボタンの音(60-app.jsx の全ボタンのタップ)が見つかる', !!tapLine);
const fgComment = {};
{ const re = /^ {4}\/\/\s+(nv\w+) … ([^\n]+)/gm; let m; while ((m = re.exec(fgBlock))) fgComment[m[1]] = m[2].trim(); }
fgKeys.forEach((k, i) => {
  // 呼び出しの形だけ数える: fgSe.名前 / se.名前 / 対応の値 : '名前' / 鳴らす並びの ['名前' / xmasNovelSeFn('名前')(xmasNovelSe('種類') の種類名は数えない)
  const used = new RegExp(`(\\bfgSe|\\bse|\\|\\| \\{\\}\\))\\.${k.key}\\b|: '${k.key}'|\\[\\s*'${k.key}'|xmasNovelSeFn\\('${k.key}'\\)`).test(code(allNovel)) || new RegExp(`fgSe\\.${k.key}\\b`).test(tapLine);
  if (!used) return;
  const b = fgBody(i).replace(/nvBusOf\('clock'\) \|\| seBus/g, "nvBusOf('clock')");
  const se = /\.connect\((seBus|reverb|nvTrim\('\w+', (seBus|reverb)\))\)/.test(b); // nvTrim = 素材ごとの大きさの節(効果音の口・響きの手前)
  const clock = /nvBusOf\('clock'\)/.test(b);
  const bad = b.match(/toDestination\(|\.connect\((uiBus|bgmGain|masterOut)\)|stopOthers\(|playBGM\(|nvBusOf\('amb'\)/g);
  check(`② fgSe.${k.key} は1つの口だけへつながる`, !bad && (se !== clock), { se, clock, bad });
  const where = new RegExp(`fgSe\\.${k.key}\\b`).test(tapLine) ? '(事件簿の中のボタンの音)' : '';
  add(clock ? '時計' : '効果音', '合成の効果音(fgSe)', k.key, `${fgComment[k.key] || ''}${where}`);
});

// ③ 素材庫の合成の音
const clockIdsM = seJs.match(/XMAS_NOVEL_LIB_CLOCK_IDS = Object\.freeze\(\[([^\]]*)\]\)/);
const clockIds = clockIdsM ? (clockIdsM[1].match(/'(\w+)'/g) || []).map((x) => x.slice(1, -1)) : [];
check('③ 時計に属する素材の名簿(XMAS_NOVEL_LIB_CLOCK_IDS)がある', clockIds.length > 0);
const synthIds = [...new Set((seJs.match(/\bS\.(\w+) = \(/g) || []).map((x) => x.slice(2, -4)))];
check('③ 素材庫の合成の音が見つかる', synthIds.length >= 10, synthIds.length);
clockIds.forEach((id) => check(`③ 時計の名簿の ${id} が素材庫にある`, synthIds.includes(id)));
const synthCalls = novelSrc.flatMap(({ f, s }) => code(s).split('\n').filter((l) => /nvSynthOut\(/.test(l)).map((l) => ({ f, l: l.trim() })));
synthCalls.forEach(({ f, l }) => {
  const viaMap = /nvSynthOut\(xmasNovelLibBusOf\(id\)\)/.test(l);
  const lit = l.match(/nvSynthOut\('(\w+)'\)[\s\S]*MH_SE_SYNTH\.play\('(\w+)'/);
  const clockPlay = /nvSynthOut\('clock'\)[\s\S]*xmasNovelClockPlay\(/.test(l); // 振り子(録音+胴鳴り)は時計の口だけ
  const ok = viaMap || clockPlay || (lit && ((lit[1] === 'clock') === clockIds.includes(lit[2])) && ['se', 'clock'].includes(lit[1]));
  check(`③ 素材の音の口は名簿どおり(${path.basename(f)})`, !!ok, l.slice(0, 120));
});
const label = {};
{ const re = /\['(\w+)', '([^']+)'/g; let m; while ((m = re.exec(seJs))) if (!label[m[1]]) label[m[1]] = m[2]; }
synthIds.forEach((id) => add(clockIds.includes(id) ? '時計' : '効果音', '素材庫の合成(L.)', id, label[id] || ''));

// ③-2 振り子(xmasNovelClockPlay): 柱時計の録音(コッ・タッ)と胴鳴り(clockHeavy)・ときどき歯車のきしみ(clockWind)。呼ぶのは時計の口だけ
const clockFilesM = seJs.match(/XMAS_NOVEL_CLOCK_FILES = Object\.freeze\(\{([^}]*)\}\)/);
const clockFiles = clockFilesM ? (clockFilesM[1].match(/'F\.([\w-]+)'/g) || []).map((x) => x.slice(3, -1)) : [];
const clockPlayCalls = [...novelSrc, { f: 'monster-hero/src/parts/14-audio.jsx', s: au }].flatMap(({ f, s }) => code(s).split('\n').filter((l) => /xmasNovelClockPlay\(/.test(l) && !/const xmasNovelClockPlay/.test(l)).map((l) => ({ f, l })));
if (clockFiles.length) {
  clockPlayCalls.forEach(({ f, l }) => {
    const ok = /nvSynthOut\('clock'\)/.test(l) || (path.basename(f) === '14-audio.jsx' && /rawOut\(\)/.test(l) && /node: out\.input/.test(amb0()) && /=== 'clock' \? clockGain\(\) : g\)/.test(amb0()));
    check(`③-2 振り子は時計の口だけで鳴る(${path.basename(f)})`, ok, l.trim().slice(0, 100));
  });
  clockFiles.forEach((id) => add('時計', '振り子の録音(xmasNovelClockPlay)', `se-xmas-${id}`, id === 'clock-tick' ? '柱時計の「コッ」' : id === 'clock-tock' ? '柱時計の「タッ」' : ''));
  add('時計', '振り子の重ね(xmasNovelClockPlay)', 'clockHeavy・clockWind', '録音の下の胴鳴りと、ときどきの歯車のきしみ(素材庫の合成を時計の口で)');
}
function amb0() { return between(au, 'const nvAmbient = async', 'const nvAmbientResume'); }

// ④ 音のファイル
const fileBody = between(au, 'const playSeFileOn = async', '\n  };');
// 音のファイルは、名前を1つずつ書いた表(UI_BUS_SE・2026-12-22 社長「お知らせの音だけ鳴らす」)の物だけがボタンの口へ行き、ほかは全部効果音の口へ行く。
//   ビートクエストの間(questMix)は効果音の口が開いているので、表の物も効果音の口から(2026-12-28 r1226-341)。
//   口を選ぶ行・表と照らす行の形がどちらも決まったままで、ほかの口へつなぐ行が無いことを見る(実際につながった先は tools/audio/ui-se-kind-check.js が全部の音で見る)
const fileRoute = /const ui = uiBusSe\(src, fg, opts\), front = ui && !questMix;/.test(fileBody) && /new Tone\.Player\(buffer\)\.connect\(front \? uiBus : seBus\)/.test(fileBody)
  && (fileBody.match(/\bfront\s*=[^=]/g) || []).length === 1 && (fileBody.match(/\.connect\(/g) || []).length === 1 && (fileBody.match(/\buiBus\b/g) || []).length === 1 && !/toDestination|bgmGain/.test(fileBody);
const fileGate = /const uiBusSe = \(src, fg, opts\) => !!\(fg && uiBus && UI_BUS_SE\.has\(String\(src\)\) && !\(opts && opts\.back\)\);/.test(au);
check('④ 音のファイルは効果音の口へ(ボタンの口へ行くのは、お知らせの表にある音だけ)', fileRoute && fileGate);
const seFiles = fs.readdirSync(path.join(ROOT, 'monster-hero/audio')).filter((f) => /^se-xmas-.*\.mp3$/.test(f)).sort();
seFiles.filter((f) => !clockFiles.includes(f.replace(/^se-xmas-/, '').replace(/\.mp3$/, ''))).forEach((f) => add('効果音', '音のファイル(F.)', f.replace(/\.mp3$/, ''), ''));
const laugh = (allNovel.match(/XMAS_NOVEL_LAUGH_SE = ['"]([^'"]+)['"]/) || [])[1];
if (laugh) add('効果音', '音のファイル', path.basename(laugh), '笑い声');
// 事件簿の音(se-xmas-* 全部・笑い声・本文と場面が名前で呼ぶ音)は、お知らせの表に1つも入っていない = 必ず効果音の口
const noticeNames = [...between(au, 'const UI_BUS_SE = new Set([', '].map(').matchAll(/'([^']+)'/g)].map((m) => `se-${m[1]}.mp3`);
const xmasSrc = fs.readdirSync(path.join(ROOT, 'monster-hero/src/parts')).filter((f) => /^79-xmas-.*\.jsx$/.test(f)).map((f) => read(`monster-hero/src/parts/${f}`)).join('\n');   // 特別編など、レイドや戦いの音も借りる場面
const novelSe = new Set([...seFiles, ...(laugh ? [path.basename(laugh)] : []), ...[...`${allNovel}\n${xmasSrc}`.matchAll(/audio\/(se-[\w-]+\.mp3)/g)].map((m) => m[1])]);
const novelInNotice = noticeNames.filter((f) => novelSe.has(f));
check('④ 事件簿の音は、お知らせの表に1つも無い', noticeNames.length > 0 && novelSe.size > seFiles.length && !novelInNotice.length, novelInNotice.join('・') || `事件簿の音 ${novelSe.size}本・表 ${noticeNames.length}本`);

// ⑤ 環境音の層
const amb = between(au, 'const nvAmbient = async', 'const nvAmbientResume');
check('⑤ 環境音の土台は環境音の口へ', /const g = new Tone\.Gain\(0\)\.connect\(nvBusOf\('amb'\) \|\| seBus\)/.test(amb));
check('⑤ 柱時計の層だけ時計の口へ(ほかの層は環境音の口)', /gc = new Tone\.Gain\(0\)\.connect\(nvBusOf\('clock'\) \|\| seBus\)/.test(amb) && /=== 'clock' \? clockGain\(\) : g\)/.test(amb));
check('⑤ 環境音の層は出口へじかにつながない', !/toDestination\(|uiBus|bgmGain/.test(code(amb)));
const layerNames = [...new Set([...amb.matchAll(/name === '(\w+)'/g)].map((m) => m[1]))];
const usedLayers = [...new Set((between(amb, 'const NV_AMB_LAYERS = {', '};').match(/'(\w+)-?'/g) || []).map((x) => x.replace(/['-]/g, '')))];
usedLayers.forEach((n) => check(`⑤ 環境音の層 ${n} に鳴らし方がある`, layerNames.includes(n)));
const ambNote = { wind: '外の風', blizzard: '吹雪', room: '部屋のすきま風', gale: '低い風の胴', avalanche: '遠くの雪崩', storm: '窓を打つ嵐', roof: '屋根のきしみ', floor: '廊下の床鳴り', creak: '古い木のきしみ', drip: '水滴', hollow: '壁の中の空気の唸り', fire: '暖炉の薪', clock: '柱時計のチク・タク(時計に意味がある場面の環境音 …Clock だけ)' };
layerNames.forEach((n) => add(n === 'clock' ? '時計' : '環境音', '環境音の層(nvAmbient)', n, ambNote[n] || ''));

// ⑥ 入口の名簿と、じかに鳴らす所が無いか
const ALLOWED = ['se', 'fgSe', 'fgPlaySeFile', 'playSeFile', 'nvSynthOut', 'nvAmbient', 'playBGM', 'fadeToBGM', 'fadeOutBGM', 'stopBGM', 'currentBgmKey', 'setNovelVolume', 'novelVolume',
  'openFilmSong', 'prepareFilmSong', 'dropFilmBytes']; // 歌つきのEDの曲(鳴らす・前もって読む・手放す)
novelSrc.forEach(({ f, s }) => {
  const calls = [...new Set((code(s).match(/Audio_\.(\w+)/g) || []).map((x) => x.slice(7)))];
  const extra = calls.filter((c) => !ALLOWED.includes(c));
  check(`⑥ ${path.basename(f)} の音の入口は対応表の物だけ`, extra.length === 0, extra);
  // 素材庫の play の「口を渡さなかったときは出口へ」(道具の試し聞き用)は除く。事件簿は必ず nvSynthOut の口を渡す
  const direct = code(s).replace(/out \|\| ctx\.destination/g, 'out').match(/new (window\.)?(webkit)?AudioContext\(|new Audio\(|toDestination\(|\.destination\b|<audio|<video/g);
  check(`⑥ ${path.basename(f)} にじかに鳴らす所が無い`, !direct, direct);
});

// 対応表
rows.forEach((r) => check(`どれかのつまみに属する: ${r.name}`, KNOBS.includes(r.knob)));
const dup = rows.map((r) => `${r.kind}:${r.name}`).filter((k, i, a) => a.indexOf(k) !== i);
check('同じ音が二度載っていない(二重に属さない)', dup.length === 0, dup);
const count = Object.fromEntries(KNOBS.map((k) => [k, rows.filter((r) => r.knob === k).length]));
const esc = (t) => String(t).replace(/\|/g, '／');
const md = [
  '# モンヒロ事件簿の音 → 音量のつまみの対応表',
  '',
  '<!-- tools/novel/xmas-novel-sound-map-check.js --write が作る。手で直さない。見張り: node tools/novel/xmas-novel-sound-map-check.js -->',
  '',
  '2026-11-29 社長「どの音がどれに対応してるかちゃんとしっかりやって」。事件簿の「音量」のつまみは 曲・効果音・環境音・時計 の4本。',
  '事件簿で鳴る音は、どれも下のどれか1本だけに属する(ゲーム全体の音量は掛けない別枠。ゲーム側で音を切っている・0 のときは鳴らない)。',
  '',
  '## つまみごとの数',
  '',
  '| つまみ | 音の数 | 通る口 |',
  '| --- | ---: | --- |',
  `| 曲 | ${count['曲']} | 曲の口(bgmGain・EDの曲は filmGain)× 曲の倍率 |`,
  `| 効果音 | ${count['効果音']} | 効果音の口(seBus・響きの reverb もここへ)× 効果音の倍率 |`,
  `| 環境音 | ${count['環境音']} | 環境音の口(nvAmbBus)× 環境音の倍率 |`,
  `| 時計 | ${count['時計']} | 時計の口(nvClockBus)× 時計の倍率 |`,
  '',
  '分け方: ずっと鳴る場所の音 = 環境音 / 時計が刻む音(柱時計のチクタク・振り子・選ぶのを待つ間)= 時計 / それ以外の1回の音(扉・足音・鐘・柱時計が打つ・判・ページ送り・ボタン)= 効果音。',
  '',
  ...KNOBS.flatMap((k) => ['', `## ${k}`, '', '| 種類 | 名前 | 中身 |', '| --- | --- | --- |', ...rows.filter((r) => r.knob === k).map((r) => `| ${esc(r.kind)} | \`${esc(r.name)}\` | ${esc(r.what)} |`)]),
  '',
].join('\n');
const docPath = path.join(ROOT, DOC);
if (WRITE) { fs.writeFileSync(docPath, md); console.log(`書いた: ${DOC}`); }
else check(`対応表 ${DOC} が今の作りと同じ(違えば --write で作り直す)`, fs.existsSync(docPath) && fs.readFileSync(docPath, 'utf8') === md);
console.log(`つまみごとの音の数: ${KNOBS.map((k) => `${k} ${count[k]}`).join(' / ')}`);
console.log(ng ? `\n${ng}件 NG` : '\nすべてOK');
process.exit(ng ? 1 : 0);

// 「ゲームにある BGM の音源は、すべて BGMアレンジで選べる」ことを見張る(2026-11-14 社長「BGMアレンジは音源すべて入れる仕組みにして」)。
//
//   node tools/audio/bgm-all-tracks-check.js
//
// 仕組み: 設定のBGMアレンジの曲の欄は BGM_TRACKS をそのまま全部並べる(絞り込みは無い)。
// だから「新しい曲を BGM_TRACKS に足す」だけで、手で一覧に書かなくても全場面の欄に並ぶ。
// ここで守るのは次の4つ。
//   A. audio/ の bgm-*.mp3 は、すべて BGM_TRACKS に入っている(入れ忘れて選べない曲を作らない)
//   B. 曲の欄が BGM_TRACKS を絞らずに並べている(絞り込みを足されても気づく)
//   C. BGM_TRACKS の id は重ならず、音源のファイルが実在する
//   D. モンヒロビートの曲(RHYTHM_SONGS の bgmTrackId)も、BGM_TRACKS にある曲を指している
// 例外は下の名前つきの一覧だけ(効果音・ジングル・デバッグ専用)。
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const settings = require('../mode/song-files/tracks').settings(read('monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'));
const app = read('monster-hero/src/parts/60-app.jsx');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

// BGM_TRACKS の本体(const BGM_TRACKS = [ ... ];)
const start = settings.indexOf('const BGM_TRACKS = [');
const end = settings.indexOf('\n];', start);
const body = start >= 0 && end > start ? settings.slice(start, end) : '';
check('BGM_TRACKS を切り出せる', body.length > 0);
const tracks = [...body.matchAll(/\{\s*id:'([^']+)'[^}]*?src:'([^']+)'/g)].map((m) => ({ id: m[1], src: m[2] }));
check('BGM_TRACKS が読める', tracks.length >= 90, `${tracks.length}曲`);

// A. audio/ の bgm-*.mp3
const EXEMPT = new Map([
  ['bgm-sheriruth-proto.mp3', 'デバッグ専用の試作(BGM_PROTO_TRACKS・プレイヤーに見せない)'],
  ['bgm-nv-snowfall.mp3', 'クリスマスの事件簿の中だけで流す(2026-12-08 社長「BGMアレンジには入れない」)'],
  ['bgm-nv-forgotten-tombs.mp3', 'クリスマスの事件簿の中だけで流す(2026-12-08 社長「BGMアレンジには入れない」)'],
  ['bgm-nv-insistent.mp3', 'クリスマスの事件簿の中だけで流す(2026-12-08 社長「BGMアレンジには入れない」)'],
  ['bgm-nv-iswear.mp3', 'クリスマスの事件簿の中だけで流す(2026-12-08 社長「BGMアレンジには入れない」)'],
  ['bgm-monsuc-xmas.mp3', 'モンサクの季節の行事(雪の夜のプレゼント)の中だけで流す自作の曲(56-monsuc-season-xmas.jsx)'],
  ['bgm-monsuc-natsu.mp3', 'モンサクの季節の行事(夏祭り)の中だけで流す自作の曲(56-monsuc-season-nt1.jsx)'],
  ['bgm-monsuc-hanami.mp3', 'モンサクの季節の行事(花見)の中だけで流す自作の曲(56-monsuc-season-hn1.jsx)'],
  ['bgm-monsuc-halloween.mp3', 'モンサクの季節の行事(ハロウィン)の中だけで流す自作の曲(56-monsuc-season-hw1.jsx)'],
  ['bgm-first-clash.mp3', '公開前のビートクエストの戦いの曲(BGM_UNRELEASED_TRACKS。公開する時に BGM_TRACKS へ移す)'],
  ['bgm-titans-march.mp3', '公開前のビートクエストの戦いの曲(BGM_UNRELEASED_TRACKS)'],
  ['bgm-fatebreaker.mp3', '公開前のビートクエストの戦いの曲(BGM_UNRELEASED_TRACKS)'],
  ['bgm-a-world-yet-to-sing.mp3', 'ビートクエストの題の画面専用の曲(BGM_UNRELEASED_TRACKS)'],
  ['bgm-harmony-haven.mp3', '公開前のビートクエストのホームの曲(BGM_UNRELEASED_TRACKS)'],
  ['bgm-the-first-echo.mp3', '公開前のビートクエストの土地の曲・第1話(BGM_UNRELEASED_TRACKS)'],
  ['bgm-forgotten-resonance.mp3', '公開前のビートクエストの土地の曲・第7話(BGM_UNRELEASED_TRACKS)'],
  ['bgm-heroes-horizon-title.mp3', 'タイトル画面で流す時だけの軽い版(2026-12-26 社長 r1223-918)。元の曲は一覧にある(下の A2 で見張る)'],
]);
const files = fs.readdirSync(path.join(root, 'monster-hero/audio')).filter((f) => /^bgm-.*\.mp3$/.test(f));
const inTracks = new Set(tracks.map((t) => path.basename(t.src)));
const lost = files.filter((f) => !inTracks.has(f) && !EXEMPT.has(f));
check('audio/ の BGM の音源が、すべて BGM_TRACKS に入っている(BGMアレンジで選べる)', lost.length === 0, lost.join(', ') || `${files.length}ファイル / 例外 ${EXEMPT.size}`);
// A2. タイトル用の軽い版(BGM_TITLE_LIGHT)は、元の曲が BGM_TRACKS にあって選べる物だけ。例外の表に載せた軽い版も、ここに登録した物だけ
const lightLine = (settings.match(/const BGM_TITLE_LIGHT = Object\.freeze\((\{.*\})\);/) || [])[1];
const lights = lightLine ? Object.entries(Function(`return (${lightLine})`)()) : [];
const lightFiles = lights.map(([, l]) => path.basename(l.src)), lightBad = [
  ...lights.filter(([id]) => !tracks.some((t) => t.id === id)).map(([id]) => `元の曲が一覧に無い: ${id}`),
  ...[...EXEMPT.keys()].filter((f) => /-title\.mp3$/.test(f) && !lightFiles.includes(f)).map((f) => `軽い版の登録が無い: ${f}`)];
check('タイトル用の軽い版は、元の曲が BGMアレンジで選べる物だけ', lights.length > 0 && lightBad.length === 0, lightBad.join(', ') || `${lights.length}曲`);
const staleExempt = [...EXEMPT.keys()].filter((f) => !files.includes(f));
check('例外の一覧に、もう無いファイルが残っていない', staleExempt.length === 0, staleExempt.join(', ') || '');

// B. 曲の欄は BGM_TRACKS を絞らない
// 2026-11 から、曲の欄は bgmListedTracks()(公開日 BGM_TRACK_LISTED_FROM より前の曲だけ隠す)を並べる。
// 公開日のほかに絞っていないこと(bgmTrackListed が公開日だけを見ている)も確かめる
const pickers = [...app.matchAll(/\{(?:BGM_TRACKS|bgmListedTracks\(\))\.([a-zA-Z]+)\(track=>/g)].map((m) => m[1]);
check('BGMアレンジの曲の欄が BGM_TRACKS をそのまま並べている(公開日前の曲を隠すほかは絞り込みなし)', pickers.length >= 1 && pickers.every((f) => f === 'map'), `${pickers.length}か所`);
const listedFn = (settings.match(/const bgmTrackListed = [\s\S]*?\n\};/) || [''])[0];
const listedOnlyDate = /BGM_TRACK_LISTED_FROM\[id\]/.test(listedFn) && !/\b(unlock|owned|hidden|debug|isUnlocked|purchased)\b/i.test(listedFn)
  && /const bgmListedTracks = \(nowMs = Date\.now\(\)\) => BGM_TRACKS\.filter\(\(track\) => bgmTrackListed\(track, nowMs\)\);/.test(settings);
check('曲の欄の絞り込みは公開日だけ(bgmTrackListed・bgmListedTracks)', listedOnlyDate);

// C. id が重ならない・音源が実在する
const ids = tracks.map((t) => t.id);
const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
check('BGM_TRACKS の id が重ならない', dup.length === 0, dup.join(', ') || '');
const missingFile = tracks.filter((t) => !fs.existsSync(path.join(root, 'monster-hero', t.src)));
check('BGM_TRACKS の音源が実在する', missingFile.length === 0, missingFile.map((t) => t.id).join(', ') || '');

// D. モンヒロビートの曲の bgmTrackId
const rhythm = read('monster-hero/data/rhythm-mode.js');
const rhythmIds = [...new Set([...rhythm.matchAll(/bgmTrackId\s*:\s*'([^']+)'/g)].map((m) => m[1]))];
const idSet = new Set(ids);
const unknown = rhythmIds.filter((id) => !idSet.has(id) && id !== 'melo_sheriruth_proto');
check('モンヒロビートの曲の bgmTrackId が、BGM_TRACKS にある曲を指している', unknown.length === 0, unknown.join(', ') || `${rhythmIds.length}種`);

console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
process.exit(failed ? 1 : 0);

#!/usr/bin/env node
// ビートクエストの「読む物語・選ぶ場面では、声ありの曲を使わない」(社長 r1226-243)と、第1章の「話の始まり = 環境音だけ → ボスに勝つと土地の曲が戻る」(r1226-274〜277)を見張る。
//
//   node tools/mode/beat-quest-story-sound-check.js
//
//  ① 後ろで流れる曲は、声が無いと測った曲だけ(場面の表・お話の表・第1〜12章の全部の行。相棒を選ぶ前と後の両方)
//  ② 声ありを使ってよいのは、名指しの1本(旅の絵のお母さんの歌の一節・r1226-277)だけ
//  ③ 第1章: 勝つまでは曲が鳴らず、環境音が必ず鳴っている(全部を消すと故障に聞こえる)。勝った行からは、その土地の曲
//     第2章から先: 勝った後も曲なし・場所の環境音だけ(r1226-745)
//  ④ 1回の音・環境音の名前とファイルがそろっている。戦いの3曲と、つなぎ目の秒が曲の中にある
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '../..'), read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let bad = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok ? '' : ` — ${detail}`}`); if (!ok) bad++; };

// 声が無い(言葉が聞き取れない)と測った曲。測り方と結果: docs/progress/beat-quest-story-sound-2026-12-27/。曲を足す時は、同じ測りをしてから載せる
const VOICELESS = ['melo_seasons_of_a_little_plaza', 'melo_emerald_rush', 'close_to_your_heart_alt', 'makutsu_no_senritsu', 'melo_erfolg_piano', 'monsuc_win', 'monsuc_lose', 'monsuc_menu', 'monsuc_rest', 'monsuc_training',
  'original_boss', 'original_home', 'original_home_2', 'original_prep', 'original_profile', 'original_market', 'original_result', 'melo_first_clash', 'melo_titans_march', 'melo_fatebreaker',
  'bq_harmony_haven', 'bq_the_first_echo', 'bq_forgotten_resonance']; // 12/29 の3曲: 頭・4分の1・真ん中・終わりの28秒ずつで、言葉なし(docs/progress/beat-quest-songs-reset-2026-12-29/)
const VOICE_OK_FILES = ['audio/se-bq-trip.mp3']; // 旅の絵の「音と色が奪われる場面」だけ
const HUSH = '__silence_bgm__';

const settings = read('monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'), audio = read('monster-hero/src/parts/14-audio.jsx'), quest = read('monster-hero/src/parts/39-beat-quest.jsx');
const bgmLine = (quest.match(/const BEAT_QUEST_BGM = Object\.freeze\((\{[^\n]+\})\);/) || [])[1];
const load = (extra = '') => {
  const c = { console, window: {}, localStorage: { getItem: () => null, setItem() {} } }; c.globalThis = c; vm.createContext(c);
  vm.runInContext(`${read('monster-hero/data/assistants.js')}\nconst BEAT_QUEST_BGM = ${bgmLine};\n${read('monster-hero/src/parts/39-beat-quest-story-sound.jsx')}\n${extra}
    this.out = { lines: beatQuestStoryLines, table: BEAT_QUEST_STORY_SOUND, amb: BEAT_QUEST_PLACE_AMB, cue: BEAT_QUEST_CUE_SE, scene: BEAT_QUEST_BGM, mood: BEAT_QUEST_STORY_BGM, chapters: beatQuestStoryChapters() };`, c);
  return c.out;
};
// 相棒を選ぶ前と後(出し分けの行を全部出す)
const forms = [['相棒を選ぶ前', load()], ['出し分けの行を全部', load('const beatQuestStarterApply = (x) => x, beatQuestStarterLineOk = () => true, beatQuestStarterCast = () => ({});')],
  // 相棒を選んだ後の、名前を入れた形(ゲームと同じで、音の表には名前の入った文が届く。選ぶ前だけの行は出ない)
  ['名前を入れた後', load('const beatQuestStarterLineOk = () => true, beatQuestStarterCast = () => ({}), beatQuestStarterApply = (x) => x.filter((l) => !l || !/^noPick/.test(l.need || "")).map((l) => (l ? { ...l, ...(l.t ? { t: l.t.replace(/\\{(pick|j1|j2|rest)\\}/g, "モッチー") } : {}), ...(l.fxText ? { fxText: l.fxText.replace(/\\{(pick|j1|j2|rest)\\}/g, "モッチー") } : {}) } : l));')]];
const G = forms[0][1];
// 出し分けの場所が替わって、相棒を選んだ後の行を見ないまま緑になるのを防ぐ
for (const no of [1, 2, 3]) check(`0 第${no}話の「出し分けの行を全部」に、相棒を選んだ後だけの行が入っている`, forms[1][1].lines(no, 'all').some((l) => l && l.need === 'pick'));

check('① 場面の曲(クエスト・地図・装備・戦い・勝ち負け)が、声なしの曲だけ', Object.values(G.scene).every((id) => VOICELESS.includes(id)), JSON.stringify(G.scene));
check('① お話の曲の表が、声なしの曲だけ', Object.values(G.mood).every((id) => VOICELESS.includes(id)), JSON.stringify(G.mood));
const last = G.chapters.reduce((n, ch) => n + ch.episodes.length, 0), voiced = [];
for (const [form, X] of forms) for (let no = 1; no <= last; no++) for (const w of ['start', 'mid', 'boss', 'end', 'all']) for (const l of X.lines(no, w)) if (l && typeof l.bgm === 'string' && l.bgm !== HUSH && l.bgm !== 'default' && !VOICELESS.includes(l.bgm)) voiced.push(`${form} 第${no}話 ${w}: ${l.bgm}`);
check(`① 全${last}話の行の曲が、声なしの曲だけ`, last >= 120 && !voiced.length, [...new Set(voiced)].slice(0, 6).join(' / '));
// ② 歌の入った音のファイルを、名指しの1本のほかに使わない(お話の1回の音に BGM の曲を使うのも止める)
const cueFiles = Object.values(G.cue).flat().map((x) => x[0]);
check('② お話の1回の音は、効果音だけ(曲や歌のファイルを混ぜない)', cueFiles.every((f) => /^se-/.test(f)) && !cueFiles.some((f) => VOICE_OK_FILES.includes(`audio/${f}.mp3`)), cueFiles.join(' '));
const trip = fs.readdirSync(path.join(root, 'monster-hero/audio')).filter((f) => /^se-bq-trip/.test(f)).map((f) => `audio/${f}`).filter((f) => !VOICE_OK_FILES.includes(f));
check('② 歌の一節のファイルは、名指しの1本だけ', !trip.length, trip.join(' '));

// ③ 第1章の流れ
const ambNames = new Set([...(audio.match(/const NV_AMB_LAYERS = \{[\s\S]*?\n      \};/) || [''])[0].matchAll(/\b(\w+): \[/g)].map((m) => m[1]));
for (const [form, X] of forms) for (let no = 1; no <= 10; no++) {
  const S = X.table[no], pre = ['start', 'mid', 'boss'].flatMap((w) => X.lines(no, w)).filter((l) => l && !/^monhero_plaza/.test(l.bg || '') && l.bq0Amb), end = X.lines(no, 'end'), errs = [];
  if (!S || !pre.length || !end.length) { check(`③ 第${no}話(${form})`, false, '行か表が無い'); continue; }
  const loud = pre.find((l) => l.bgm !== HUSH); if (loud) errs.push(`勝つ前に曲が鳴る: ${loud.bgm} ${(loud.fxText || loud.t || '').slice(0, 20)}`);
  for (const l of [...pre, ...end]) { if (l.bgm === HUSH && (!l.bq0Amb || l.bq0Amb === 'none')) errs.push(`無音になる行: ${(l.fxText || l.t || '').slice(0, 20)}`); if (l.bq0Amb && l.bq0Amb !== 'none' && !ambNames.has(l.bq0Amb)) errs.push(`無い環境音: ${l.bq0Amb}`); }
  if (!end.some((l) => l.bgm === S.back)) errs.push('勝った後に、土地の曲が一度も鳴らない');
  if (no !== 10 && end[0].bgm !== S.back) errs.push(`勝った行の曲が ${end[0].bgm}`);
  const odd = end.find((l) => l.bgm !== HUSH && l.bgm !== S.back); if (odd) errs.push(`土地の曲でない: ${odd.bgm}`);
  for (const [head] of S.rows || []) if (![...pre, ...end].some((l) => `${l.fxText || ''}${l.t || ''}`.includes(head))) errs.push(`文が見つからない: ${head}`);
  const all = X.lines(no, 'all').filter((l) => l && l.bq0Amb), n = all.filter((l) => l.bgm === S.back).length; if (!n) errs.push('通しで読むと、曲が戻らない');
  // 通して読み返す時も、勝った後の行の曲は、ふつうに勝った時と同じ(名前の入る行を見つけられず、2行遅れていた・2026-12-28)
  const key = (l) => `${l.who || ''}|${l.fxText || ''}|${l.t || ''}`, miss = no === 10 ? [] : end.filter((l) => l && l.bq0Amb && !all.some((x) => key(x) === key(l) && x.bgm === l.bgm)); if (miss.length) errs.push(`通しで読むと、曲がふつうの時と違う行: ${miss.length}行 ${(miss[0].fxText || miss[0].t || '').slice(0, 20)}`);
  check(`③ 第${no}話(${form}): 始まりは環境音だけ、勝つと ${S.back}`, !errs.length, [...new Set(errs)].slice(0, 4).join(' / '));
}
{ // 第2章から先も、読む場面では曲を鳴らさない(r1226-745)。ゲームの外(広場)だけ今までの曲。場所の名前には、全部音を決めてある
  const SEA = 'monsuc_training', BOX = 'monsuc_menu', errs = [], bare = new Set(), sea = []; let n = 0;
  for (const [form, X] of forms) for (let no = 11; no <= last; no++) for (const w of ['start', 'mid', 'boss', 'end', 'all']) { let at = '', place = ''; for (const l of X.lines(no, w)) { if (!l) continue; if (typeof l.bg === 'string' && l.bg !== 'none') { at = l.bg; place = l.bqPlace || l.bg; } if (at === 'monhero_plaza') continue; n++; if (no === 20 && l.bgm === SEA) { sea.push(l); continue; } if (no === 30 && l.bgm === BOX) continue; // 第30話は下で見る
   
    if (l.bgm !== HUSH) errs.push(`${form} 第${no}話 ${w}: 曲 ${l.bgm}`); if (!l.bq0Amb || l.bq0Amb === 'none' || !ambNames.has(l.bq0Amb)) errs.push(`${form} 第${no}話 ${w}: 環境音 ${l.bq0Amb}`); if (l.bq0Amb === 'bqAir' && !l.bandBig && place) bare.add(place); } }
  check('③ 第2章から先: 広場と歌が戻る所のほかは曲なし・場所の環境音だけ', n > 1000 && !errs.length, `${n}行 ${[...new Set(errs)].slice(0, 4).join(' / ')}`);
  { // 第2章第10話だけは、歌が戻る行から場面の終わりまで曲(r1226-748)。その前の行は曲なし
    const end = G.lines(20, 'end').filter(Boolean), i = end.findIndex((l) => l.t && l.t.startsWith('おかえりなさーい！')), j = end.findIndex((l) => l.bg === 'monhero_plaza');
    check('③ 第2章第10話: 歌が戻る行から場面の終わりまで、曲が鳴る。その前は環境音だけ', sea.length > 0 && i > 0 && j > i && end.slice(0, i).every((l) => l.bgm === HUSH && l.bq0Amb !== 'none') && end.slice(i, j).every((l) => l.bgm === SEA && l.bq0Amb === 'none') && ['start', 'mid', 'boss'].every((w) => G.lines(20, w).every((l) => !l || l.bgm !== SEA)), `${i} ${j}`); }
  { // 第3章第10話だけは、八つの音が箱に戻る行から場面の終わりまで曲(r1226-765)
    const end = G.lines(30, 'end').filter(Boolean), i = end.findIndex((l) => l.t === '今度は、ぼくにも聞こえるっちー！'), k = end.findIndex((l) => l.bg === 'monhero_plaza'), j = k < 0 ? end.length : k;
    check('③ 第3章第10話: 八つの音が箱に戻る行から場面の終わりまで、曲が鳴る。その前は環境音だけ', i > 0 && j > i && end.slice(0, i).every((l) => l.bgm === HUSH && l.bq0Amb !== 'none') && end.slice(i, j).every((l) => l.bgm === BOX && l.bq0Amb === 'none') && ['start', 'mid', 'boss'].every((w) => G.lines(30, w).every((l) => !l || l.bgm !== BOX)), `${i} ${j}`); }
  check('③ 第2章から先の場所に、音を決めていない所がない', !bare.size, [...bare].join(' '));
}
const cueKeep = G.lines(3, 'boss')[0].bq0Se; check('③ 1回の音の並びは、毎回同じ物(作り直すと、描き直しのたびに鳴り直す)', cueKeep && cueKeep === G.lines(3, 'boss')[0].bq0Se);
check('③ 第10話の祭りは、マーケットの曲(r1226-276)', G.table[10].back === 'original_market' && G.mood.festival === 'original_market');

// ④ ファイルと、戦いの3曲
const app = read('monster-hero/src/parts/60-app.jsx'), known = new Set([...Object.keys(G.cue), ...[...app.matchAll(/cue === '(\w+)'/g)].map((m) => m[1])]);
const used = new Set(); for (const [, X] of forms) for (let no = 1; no <= last; no++) X.lines(no, 'all').forEach((l) => ((l && l.bq0Se) || []).forEach((c) => used.add(c.split('@')[0]))); // 「名前@遅らせるミリ秒」
check('④ 台本が使う1回の音の名前に、全部音が付いている', [...used].every((c) => known.has(c)), [...used].filter((c) => !known.has(c)).join(' '));
check('④ 1回の音のファイルがある', cueFiles.every((f) => fs.existsSync(path.join(root, `monster-hero/audio/${f}.mp3`))), cueFiles.filter((f) => !fs.existsSync(path.join(root, `monster-hero/audio/${f}.mp3`))).join(' '));
check('④ 仲間になる流れの約束の音(joinBeat・joinGrass・joinClap・joinBell・joinSteps)がある', ['joinBeat', 'joinGrass', 'joinClap', 'joinBell', 'joinSteps'].every((c) => G.cue[c]));
{ // 「とん、とん、とん」が同時に鳴らない(r1226-361)。跳ねる動きと同じ間があき、手拍子と麦の音は最後の「とん」より後
  const rows = forms[1][1], bad = [], big = []; let many = 0;
  for (let no = 1; no <= 10; no++) for (const l of rows.lines(no, 'all')) { const at = ((l && l.bq0Se) || []).filter((c) => /^join(Beat|Clap|Grass)/.test(c)).map((c) => [c.split('@')[0], Number(c.split('@')[1])]), beats = at.filter((x) => x[0] === 'joinBeat').map((x) => x[1]); if (beats.length > 1) many++; if (l && l.big) big.push([l.big, beats.length]);
    if (beats.some((x, i) => !Number.isFinite(x) || (i && x - beats[i - 1] < 300)) || (!/^join/.test((l && l.big) || '') && beats.length && at.some((x) => x[0] !== 'joinBeat' && x[1] < beats[beats.length - 1]))) bad.push(l.fxText || l.t); }
  check('④ 「とん、とん、とん」は、足が着くたびに1回ずつ鳴る(同時に鳴らない)', many >= 5 && !bad.length && big.length === 3 && big.every(([k, n]) => n === (/^three/.test(k) ? 3 : 2)), `${many} ${JSON.stringify(big)} ${bad.slice(0, 2).join(' / ')}`); }
for (const [scene, id] of [['minion', 'melo_first_clash'], ['mid', 'melo_titans_march'], ['boss', 'melo_fatebreaker']]) {
  const row = settings.match(new RegExp(`\\{ id:'${id}'[^}]*\\}`)), t = row && Function(`return (${row[0]})`)();
  check(`④ 戦いの曲 ${scene} = ${id}。音源があり、終わりの手前で途中へ戻る`, G.scene[scene] === id && t && fs.existsSync(path.join(root, 'monster-hero', t.src)) && t.loopFrom > 0 && t.loopTo > t.loopFrom + 30, JSON.stringify(t));
}
// 後ろの曲と、技で叩く曲のくじが重なると、同じ曲が続いて聞こえる(検査 beat-quest-audio-fail-check も1曲しか見分けられない)
const pool = [...read('monster-hero/src/parts/39-beat-quest-song-beats.jsx').matchAll(/^ +'?([a-z_0-9]+)'?:/gm)].map((m) => m[1]), behind = new Set([...Object.values(G.scene), ...Object.values(G.table).map((x) => x.back)]);
const same = pool.filter((id) => behind.has(id) || behind.has(`melo_${id}`)); check('④ 後ろの曲と、技で叩く曲のくじは重ならない(前からある Emerald Rush だけ)', pool.length > 20 && same.every((id) => id === 'emerald_rush'), same.join(' '));
// 敵の印 → 曲の場面(ムーまで新しいボスの曲に替わらない・何戦目かでは決めない)
const from = quest.indexOf('const BEAT_QUEST_MOO_LOOKS'), sceneOf = Function(`const BEAT_QUEST_TURN_BOSSES = [{ id: 'weekly' }];${quest.slice(from, quest.indexOf('let beatQuestBgmSceneNow', from))}; return beatQuestBattleBgmScene;`)();
const fight = (foe, more = {}) => sceneOf({ foe, bossId: 'bq_story_3', run: { step: 1 }, ...more });
for (const [name, b, want] of [['手下', fight({ kind: 'minion' }), 'minion'], ['エリート', fight({ kind: 'elite' }), 'mid'], ['ミミック', fight({ kind: 'mimic' }), 'mid'], ['修行の場のボス', fight({ kind: 'boss' }, { bossId: 'bq_train_x' }), 'mid'], ['話のボス', fight({ kind: 'boss' }), 'boss'], ['今週のボス', fight({ kind: 'boss' }, { bossId: 'weekly' }), 'boss'],
  ...['BqMoo', 'BqAwakeMoo', 'BqFadingMoo'].map((look) => [`ムー(${look})`, fight({ kind: 'boss', look }), 'moo']), ['勝ち', fight({ kind: 'boss' }, { over: 'win', run: { ended: true } }), 'win'], ['負け', fight({ kind: 'boss' }, { over: 'lose', run: { ended: true } }), 'lose']]) check(`④ ${name}の曲の場面は ${want}(${G.scene[want]})`, b === want, b);
const bgmTracks = settings.slice(settings.indexOf('const BGM_TRACKS = ['), settings.indexOf('\n];'));
check('④ 公開前は、戦いの3曲を BGMアレンジの一覧に出さない', /const BEAT_QUEST_RELEASE = true/.test(quest) || !/melo_(first_clash|titans_march|fatebreaker)/.test(bgmTracks));
{ // 修行の場を選んだ時は、同じ土地の話と同じ音(2026-12-31 社長「クリアしてないのに修行を押すと変な音楽が流れる」)。予備の地図の曲へ落ちない
  const scr = read('monster-hero/src/parts/80-screen-rhythm-quest.jsx'), i = scr.indexOf('const BEAT_QUEST_TRAIN_SPOTS'), ch1 = scr.slice(i, scr.indexOf('\n  ]),', i));
  const spots = [...ch1.matchAll(/id: '(c1_\w+)'[^\n]*? after: (\d+)[^\n]*?story-bg\/(\w+)\./g)];
  check('⑤ 第1章の修行の場は、どれも同じ土地の話がある', spots.length === 4 && spots.every(([, , no, bg]) => G.table[no] && G.table[no].at === bg), JSON.stringify(spots.map((x) => x.slice(1))));
  check('⑤ 地図は、修行の場を選んだ時も土地の番号を渡す', /const placeNo = epNo \|\| .*beatQuestTrainSpot\(cur\.train\).*\.after/.test(scr) && scr.includes('beatQuestSetMapSpot(placeNo, spotWon)'));
}
console.log(bad ? `\n${bad}件 NG` : '\nすべてOK'); process.exit(bad ? 1 : 0);

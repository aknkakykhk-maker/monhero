#!/usr/bin/env node
// 会話イベントの途中で曲を替える(2026-10-17 社長「途中で変わるのいいね」)の作りを見る。
//
//   node tools/assistant/event-line-bgm-check.js
//
//   ① eventScriptBgmAt: その行までに書かれた最後の bgm を返す。無ければ null。曲の表に無い id は使わない
//   ② 台本に書いた bgm はすべて曲の表(BGM_TRACKS)にある
//   ③ bgm を書いていない会話イベントは今までどおり(曲は会話イベントの1曲だけ)
//   ④ 曲を替えるときは今の曲を下げてから移す(Audio_.fadeToBGM・EVENT_BGM_FADE_MS)。同じお話の中で替わるときだけ使う
//   ⑤ 案D(tactics_types)は、名乗りまでイベントBGM 1、ドラが前に立つ行から戦場の疾風。公開の印は偽(回想に出ない)
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

const bgm = require('../mode/song-files/tracks').settings(read('monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'));
const ctx = {};
vm.createContext(ctx);
const tracksSrc = bgm.slice(bgm.indexOf('const BGM_TRACKS = ['), bgm.indexOf('];', bgm.indexOf('const BGM_TRACKS = [')) + 2);
vm.runInContext(tracksSrc.replace(/^const /, 'var '), ctx);
const fnStart = bgm.indexOf('const eventScriptBgmAt = ');
const fnSrc = bgm.slice(fnStart, bgm.indexOf('\n};', fnStart) + 3);
vm.runInContext(fnSrc.replace(/^const /, 'var '), ctx);
const at = ctx.eventScriptBgmAt;
const ids = new Set(ctx.BGM_TRACKS.map((t) => t.id));

// ①
const s = [{ t: 'a' }, { t: 'b', bgm: 'senjou_no_shippuu' }, { t: 'c' }, { t: 'd', bgm: 'no_such_song' }];
check('① 書いてある行より前は null', at(s, 0) === null);
check('① 書いた行からその曲', at(s, 1) === 'senjou_no_shippuu' && at(s, 2) === 'senjou_no_shippuu');
check('① 曲の表に無い id は使わない(前の曲のまま)', at(s, 3) === 'senjou_no_shippuu');
check('① 台本が無い・空なら null', at(null, 0) === null && at([], 0) === null);
const pause = [s[1], { bgm: '__silence_bgm__' }, {}, s[1]];
check('港町はひと休みから次の曲まで無音', at(pause, 1, true) === '__silence_bgm__' && at(pause, 2, true) === '__silence_bgm__' && at(pause, 3, true) === s[1].bgm);
check('ほかの会話では従来の曲を保つ', at(pause, 1) === s[1].bgm);

// ② ③ ⑤
const assistants = read('monster-hero/data/assistants.js');
// bgm:'default' は曲ではなく「会話イベントの曲へ戻す」印(2026-11-05 えるびんのお話)。曲の数には入れず、下で別に見る
const writtenAll = [...assistants.matchAll(/\bbgm:'([^']+)'/g)].map((m) => m[1]);
const written = writtenAll.filter((id) => id !== 'default');
{
  const bgmSrc = require('../mode/song-files/tracks').settings(fs.readFileSync(path.join(root, 'monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'), 'utf8'));
  check("⑥ bgm:'default' で会話イベントの曲へ戻せる(eventScriptBgmAt が 'default' を読む)", /if \(id === 'default'\) found = null;/.test(bgmSrc));
}
// ★咲かせて！ハナウタ・ノート(2026-11-22 社長「新曲3曲を演出でうまく使って」)は、まだ main に入っていない新曲の曲名も先に書いてある。
//   曲の表に無いあいだは eventScriptBgmAt が無視してお話の曲のまま鳴る(止まらない)。曲が入ればその曲になる。ここだけ「入る予定の曲」として許す
const FLOWER3_PENDING_TRACKS = new Set(['melo_brand_new_sky', 'melo_kimimachi_loop']);
check('② 台本に書いた bgm はすべて曲の表にある(ハナウタ・ノートの入る予定の新曲を除く)', written.length > 0 && written.every((id) => ids.has(id) || FLOWER3_PENDING_TRACKS.has(id)), written.filter((id) => !ids.has(id)).join(', '));
const types = assistants.slice(assistants.indexOf('const ASSISTANT_TACTICS_TYPES = ['), assistants.indexOf('];', assistants.indexOf('const ASSISTANT_TACTICS_TYPES = [')));
const lines = types.split('\n').filter((l) => /\{ who:/.test(l));
const switchAt = lines.findIndex((l) => /bgm:'senjou_no_shippuu'/.test(l));
check('⑤ 案Dはドラが前に立つ行から戦場の疾風', switchAt > 0 && /who:'dra'/.test(lines[switchAt]) && /タンク/.test(lines[switchAt]), `${switchAt + 1}行目`);
// 2026-10-22 きゅうこの加入のお話も、きゅうこ登場の前に Toward the Stars へ替える(社長の決定。holdMs で数秒止まる)
// 2026-11-02 イベント「鍵の向こう側へ」第7話も、演奏が始まる所で Stay With Me short に替え、鍵を回す所で Rebellion に戻す(社長の決定)
// えるびんの加入のお話(2026-11-05・社長の指定で「茨の王の怒り」。公開前)も足した
// 2026-11-07 モンヒロビート本オープンのお話も、③のクラッカーから Rising Hope へ替える(社長「切り替え案」)
// 2026-11-14 モンヒロサクセス第1話も、門ではメインの曲、夕方の山場で休養の曲へ替える(ココロ。ミハリ8の指摘で足した)
// 2026-11-16 モンヒロサクセス第2話も、台本どおり 門=メイン・滝=トレーニング・会場=大会・山場=勝利・受付=メイン と替える(ココロ4)
// 2026-11-22 あつとみゅあの歌のお話も、お披露目の行(あつ有・あつ無の2行)から曲 Beyond the Same Sky へ替える(r1119-076)
// 2026-11-21 えるびんの歌のお話も、お披露目の行から Desert Crown へ替える(社長 r1119-079・台本の「ここから BGM をこの曲に」)
// 2026-12-10 ビートダンジョンのお話(第1〜5話・r1210-091)も、曲「MAKE ROOM」を各話に1回ずつ(5か所)流す
// 2026-12-07 イッサ博士の歌のお話も、お披露目の行から曲「ネジは1本」へ替える(r1207-007)
// 2026-11-26 クリスマスの序章(聖夜の名探偵・r1126-013)も、外側の OUT-0-2 で呪われた騎士の時計仕掛け(不)、ゲームの中の C0-2「出発の朝」で Close To Your Heart -BGM-(温)へ替える(r1126-022 追記7)
check('③ bgm を書いているのは案Dと、きゅうこの加入のお話と、鍵の向こう側へ第7話と、えるびんの加入のお話と、本オープンのお話と、モンヒロサクセス第1話・第2話と、あつとみゅあの歌のお話と、えるびんの歌のお話と、イッサ博士の歌のお話と、ビートダンジョンのお話第1〜5話(MAKE ROOM)と、咲かせて！ハナウタ・ノート(7か所)と、聖夜の名探偵の序章だけ(ほかの会話イベントは今までどおり)',
  written.length === 31 && written.filter((id) => id === 'melo_make_room').length === 5 && written.includes('melo_neji_wa_ippon') && written.filter((id) => id === 'close_to_your_heart_alt').length === 1 && written.filter((id) => id === 'melo_dullahan_clockwork').length === 1 && written.filter((id) => id === 'melo_brand_new_sky').length === 3 && written.filter((id) => id === 'melo_zenbu_hissatsuwaza').length === 2 && written.filter((id) => id === 'melo_kimimachi_loop').length === 2 && written.filter((id) => id === 'melo_beyond_the_same_sky').length === 2 && written.includes('melo_desert_crown') && written.includes('monsuc_training') && written.includes('monsuc_cup') && written.includes('monsuc_win') && written.includes('monsuc_menu') && written.includes('monsuc_rest') && written.includes('melo_rising_hope') && written.includes('melo_wrath_of_the_thorn_king') && written.includes('senjou_no_shippuu') && written.includes('melo_toward_the_stars_short')
  && written.includes('melo_stay_with_me_short') && written.includes('melo_rebellion'), written.join(', '));
check('⑤ 案Dの会話イベントの曲はイベントBGM 1', /tactics_types:'tacticsTypesEvent'/.test(bgm) && /tacticsTypesEvent:'original_event_01'/.test(bgm));
const core = read('monster-hero/src/parts/10-core.jsx');
check('⑤ 案Dはヘイトの公開の印と一緒に出る', /get tacticsTypes\(\) \{ return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS\.tacticsHate === true; \}/.test(core) && /releaseFlag: 'tacticsTypes'/.test(assistants));

// ④
const audio = read('monster-hero/src/parts/14-audio.jsx');
const app = read('monster-hero/src/parts/60-app.jsx');
check('④ 音の部品に fadeToBGM があり、外から呼べる', /const fadeToBGM = \(key, ms = 800\)/.test(audio) && /playBGM, fadeToBGM, (?:fadeOutBGM, )?stopBGM/.test(audio));
check('④ 次の曲を鳴らすときは下げる予定を消してから音量を戻す', /const applyTrackGain = track => \{ if \(bgmGain\) \{ try \{ bgmGain\.gain\.cancelScheduledValues\(0\)/.test(audio));
check('④ 同じお話の中で曲が替わるときだけ下げてから移す', /prev && prev\.id === eventId && prev\.key !== key\) Audio_\.fadeToBGM\(key, EVENT_BGM_FADE_MS\)/.test(app) && /const EVENT_BGM_FADE_MS = 800;/.test(bgm));
check('④ 曲の決め方は、行の bgm → 会話イベントの曲 の順', /if \(eventLineBgm\) return eventLineBgm;\n\s*if \(eventBgmScene\) return bgmArrangementWithEventDefault/.test(app));

console.log(failed ? `\nNG ${failed}件` : '\nすべてOK');
process.exit(failed ? 1 : 0);

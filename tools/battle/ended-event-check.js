// 終わったイベントが、今も起きる・出る・入れる所が無いかを、日付を決めて確かめる(通信はしない・ブラウザも使わない)。
// 台帳 r1206-031 追記(社長 2026-12-07「しかもまだハロウィンイベント発生してる。直したんじゃないの？」「古いイベントなんだからどことか関係なくない？」)。
//
// 見るもの(日付は、いまの時刻と、固定の日付いくつか)
//   ① 期間の表(10-core.jsx の EVENT_STORY_PERIODS)の終わりの時刻が、各イベントの正本と同じ
//   ② お話: 終わったイベントのお話は、見た人・参加した人でも自動では流さない(閉幕・終章だけ終わってから2週間)。開催中は流れる
//   ③ HOME でお話を流す所(60-app.jsx)が、どの入口から並んでもこの判定を通す
//   ④ 助手の告知: 終わったイベントのことを話す告知は、終わりの時刻(notifyUntil)を持ち、期間の外では出ない
//   ⑤ ヘルプ: 開催中の書き方の項目は「開催中だけ」の印で出し入れする
//   ⑥ 入口: レイドの期間・ビートのイベント・キャンペーン・画面テーマ・タイトル画像の先読みが、期間の外で終わったイベントを返さない
// 見返し用(イベント回想・過去の報酬・ショップに残した衣装やアイコン)は、ここでは見ない(意図して残している)。
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok || process.env.VERBOSE) console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const P = 'monster-hero/src/parts/';
const core = read(P + '10-core.jsx');
const app = read(P + '60-app.jsx');
const rel = read(P + '17-release-changelog-login-missions.jsx');
const jack = read(P + '35-raid-jack.jsx');
const bgm = read(P + '13-bgm-and-rhythm-settings.jsx');
const rhythmEventSrc = read('monster-hero/data/rhythm-event.js');
const help = read('monster-hero/data/help.js');
const indexHtml = read('monster-hero/index.html');

// 検査する時刻: いま・社長が見た日・年明け(クリスマスが終わって2週間より後)
const DATES = [Date.now(), Date.parse('2026-12-07T22:50:00+09:00'), Date.parse('2027-01-20T12:00:00+09:00')];
const jst = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');

// ---- ① 期間の表 ----
const block = (() => {
  const a = core.indexOf('const EVENT_STORY_CLOSING_GRACE_MS');
  const b = core.indexOf('const EVENT_REPLAY_END_AT');
  return a >= 0 && b > a ? core.slice(a, core.indexOf('\n', b) + 1) : '';
})();
check('10-core.jsx に期間の表(EVENT_STORY_PERIODS)と判定(eventStoryAutoPlayOpen)がある', /EVENT_STORY_PERIODS/.test(block) && /eventStoryAutoPlayOpen/.test(block));
const ctx = { Object, Date, Number, String, Array, JSON, Math, RegExp, Error };
vm.createContext(ctx);
vm.runInContext(`${block}\nthis.o={EVENT_STORY_PERIODS,eventStoryAutoPlayOpen,EVENT_REPLAY_END_AT,EVENT_STORY_CLOSING_GRACE_MS};`, ctx);
const { EVENT_STORY_PERIODS, eventStoryAutoPlayOpen, EVENT_STORY_CLOSING_GRACE_MS } = ctx.o;
const periodById = Object.fromEntries(EVENT_STORY_PERIODS.map((p) => [p.id, p]));
const strConst = (src, name) => { const m = new RegExp(`const ${name} = '([^']+)'`).exec(src); return m ? m[1] : null; };
const jackEnd = (/endAt: '([^']+)'/.exec(jack.slice(jack.indexOf('const RAID_JACK_EVENT'))) || [])[1];
check('ハロウィン・ジャックの終わりが正本と同じ(RAID_JACK_EVENT.endAt・RAID_JACK_END_AT・HALLOWEEN_NIGHT_END_AT)',
  !!periodById.halloween_night_2026 && [jackEnd, strConst(rel, 'RAID_JACK_END_AT'), strConst(rhythmEventSrc, 'HALLOWEEN_NIGHT_END_AT')].every((v) => v === periodById.halloween_night_2026.endAt));
check('クリスマスの終わりが正本と同じ(RAID_XMAS_END_AT)', !!periodById.xmas_2026 && strConst(rel, 'RAID_XMAS_END_AT') === periodById.xmas_2026.endAt);
// ビートのイベントは data/rhythm-event.js の RHYTHM_EVENTS(id → endAt)
const rctx = { Object, Date, Number, String, Array, JSON, Math, RegExp, Error, Set, Map, console };
vm.createContext(rctx);
vm.runInContext(`${rhythmEventSrc}\nthis.o={RHYTHM_EVENTS,rhythmLimitedEventAt,rhythmEventPointCampaignAt,RHYTHM_EVENT_REWARD_CLAIM_MS,RHYTHM_EVENT_POINT_CAMPAIGNS};`, rctx);
const R = rctx.o;
for (const p of EVENT_STORY_PERIODS.filter((x) => R.RHYTHM_EVENTS.some((e) => e.id === x.id))) {
  const ev = R.RHYTHM_EVENTS.find((e) => e.id === p.id);
  check(`「${p.name}」の終わりが data/rhythm-event.js と同じ`, Date.parse(ev.endAt) === Date.parse(p.endAt), `${ev.endAt} / ${p.endAt}`);
}
check('閉幕のお話を流す幅は、報酬の受取期限と同じ2週間', EVENT_STORY_CLOSING_GRACE_MS === R.RHYTHM_EVENT_REWARD_CLAIM_MS);

// ---- ② お話 ----
// 回想の一覧(data/assistants.js の EVENT_REPLAYS)の id のうち、表のどれかに入るもの
const assistants = read('monster-hero/data/assistants.js');
const replayIds = [...new Set([...assistants.slice(assistants.indexOf('const EVENT_REPLAYS')).matchAll(/\bid:\s*'([a-z0-9_]+)'/g)].map((m) => m[1]))];
const eventStoryIds = replayIds.filter((id) => EVENT_STORY_PERIODS.some((p) => p.story.test(id)));
check('お話の id を回想の一覧から拾えた(ハロウィン・ジャックを含む)', eventStoryIds.includes('halloween_night_2026_part1') && eventStoryIds.includes('raid_jack_ending_cleared'), `${eventStoryIds.length}本`);
for (const now of DATES) {
  const bad = [];
  for (const id of eventStoryIds) {
    const p = EVENT_STORY_PERIODS.find((x) => x.story.test(id));
    const end = Date.parse(p.endAt);
    const want = now < end || (p.closing.includes(id) && now < end + EVENT_STORY_CLOSING_GRACE_MS);
    if (eventStoryAutoPlayOpen(id, now) !== want) bad.push(id);
  }
  check(`${jst(now)}: 終わったイベントのお話は自動で流れない(開催中・閉幕の2週間は流れる)`, bad.length === 0, bad.slice(0, 5).join(', '));
  const stillPlaying = eventStoryIds.filter((id) => /^(halloween_night_2026_|raid_jack_)/.test(id) && eventStoryAutoPlayOpen(id, now));
  if (now >= Date.parse('2026-11-15T04:00:00+09:00')) check(`${jst(now)}: ハロウィン・ジャックのお話は1本も自動で流れない(参加した人も)`, stillPlaying.length === 0, stillPlaying.join(', '));
}
check('開催中(2026-10-20)はハロウィン・ジャックのお話が流れる', eventStoryAutoPlayOpen('halloween_night_2026_part1', Date.parse('2026-10-20T12:00:00+09:00')) && eventStoryAutoPlayOpen('raid_jack_story_2', Date.parse('2026-10-20T12:00:00+09:00')));
check('終章は終わってから2週間だけ流れる(11/5 は流れ・11/15 4:00 からは流れない)', eventStoryAutoPlayOpen('raid_jack_ending_cleared', Date.parse('2026-11-05T12:00:00+09:00'))
  && !eventStoryAutoPlayOpen('raid_jack_ending_cleared', Date.parse('2026-11-15T04:00:00+09:00')) && !eventStoryAutoPlayOpen('raid_jack_story_2', Date.parse('2026-11-05T12:00:00+09:00')));
// 期間中に途中まで見た人(第1部・第1.5部・遊び方・第2部まで見た参加者 / 鍵の向こう側へ・ハナウタ・ノートの第1話だけ見た人)。
//   見ていない続き・終章が、今日の日付で1本も流れないこと(r1207-042)
{
  const partway = ['halloween_night_2026_part1', 'raid_jack_story_1b', 'raid_jack_howto', 'raid_jack_story_2', 'pandora_wings_2026_ep1', 'flower3_2026_ep1'];
  for (const now of DATES) {
    const left = eventStoryIds.filter((id) => !partway.includes(id) && now >= Date.parse(EVENT_STORY_PERIODS.find((x) => x.story.test(id)).endAt) + EVENT_STORY_CLOSING_GRACE_MS)
      .filter((id) => eventStoryAutoPlayOpen(id, now));
    check(`${jst(now)}: 期間中に途中まで見た人にも、終わったイベントの続きは流れない`, left.length === 0, left.slice(0, 5).join(', '));
  }
}
check('イベントに属さないお話は止めない', eventStoryAutoPlayOpen('tactics_intro', DATES[1]) && eventStoryAutoPlayOpen('rhythm_grand_open', DATES[1]));

// ---- ③ HOME でお話を流す所 ----
const consumer = (() => { const i = app.indexOf("setEventReplay({ id: storyId, step: 0, live: true });"); return i > 0 ? app.slice(app.lastIndexOf('useEffect(() => {', i), i) : ''; })();
check('お話を流す所は、終わったイベントのお話を流さない(どこから並んでも)', /if \(!eventStoryAutoPlayOpen\(storyId, Date\.now\(\)\)\) return;/.test(consumer));
const watch = (() => { const a = app.indexOf('const playableNow = (storyId) =>'); const b = app.indexOf('② 助手の告知', a); return a > 0 && b > a ? app.slice(a, b) : ''; })();
check('1分おきの見回りは、並べる候補を playableNow(見ていない + 期間の内)で選ぶ', !!watch && !/find\(id => (id && )?notPlayedYet\(id\)/.test(watch) && !/\.some\(notPlayedYet\)/.test(watch) && !/liveStoryId && notPlayedYet/.test(watch));
check('ハロウィンの終章の流し直しも期間の判定を通す', /if \(!replayId \|\| !eventStoryAutoPlayOpen\(replayId, Date\.now\(\)\)\) return;/.test(app));

// ---- ④ 助手の告知 ----
{
  const nctx = { console };
  vm.createContext(nctx);
  vm.runInContext(`${read('monster-hero/data/changelog.js')}\n${assistants}\nthis.o={CHANGELOG,ASSISTANT_UPDATE_NOTICE_SCRIPTS,assistantNoticeWithinPeriod};`, nctx);
  const { CHANGELOG, ASSISTANT_UPDATE_NOTICE_SCRIPTS: SC, assistantNoticeWithinPeriod } = nctx.o;
  const kw = /ハロウィン|ジャック|かぼちゃ|カボチャ|鍵の向こう側|ハナウタ|交響祭|聖夜の名探偵/;
  const notices = CHANGELOG.filter((e) => e && e.assistantNotice && kw.test(JSON.stringify(SC[e.assistantNotice.id] || '') + e.title));
  const noUntil = notices.filter((e) => !e.assistantNotice.notifyUntil).map((e) => e.assistantNotice.id);
  check('終わりのあるイベントのことを話す告知は、どれも終わりの時刻(notifyUntil)を持つ', noUntil.length === 0, noUntil.join(', '));
  for (const now of DATES) {
    const open = notices.filter((e) => assistantNoticeWithinPeriod(e.assistantNotice, now))
      .filter((e) => { const p = EVENT_STORY_PERIODS.find((x) => kw.test(x.name) && (e.title + JSON.stringify(SC[e.assistantNotice.id] || '')).includes(x.name.split('／')[0])); return !p || (now >= Date.parse(p.endAt) && !(Date.parse(e.assistantNotice.notifyFrom) >= Date.parse(p.endAt))); }) // 終わった後に出し始める告知(「終わりました」の知らせ)は、出てよい
      .map((e) => e.assistantNotice.id);
    check(`${jst(now)}: 終わったイベントの告知は出ない`, open.length === 0, open.join(', '));
  }
}

// ---- ⑤ ヘルプ ----
check('ヘルプ「カボチャの大王ジャック(イベント)」は開催中だけ(raidJackLive)', /id: 'raid-jack'[^\n]*releaseFlag:'raidJackLive'/.test(help));
check('ヘルプのハロウィン・ナイトの説明(ビートP5倍・HOME BGM)は開催中だけ(halloweenNightLive)',
  /releaseFlag:'halloweenNightLive', title:'ハロウィン・ナイト（/.test(help) && /releaseFlag:'halloweenNightLive', title:'イベント中のHOME BGM'/.test(help));
check('halloweenNightLive は終わりの時刻を見る', /get halloweenNightLive\(\) \{[^}]*HALLOWEEN_NIGHT_END_AT[^}]*Date\.now\(\) < Date\.parse\(until\)/.test(rel));
check('raidJackLive は終わりの時刻を見る', /get raidJackLive\(\) \{[^}]*Date\.now\(\) < Date\.parse\(RAID_JACK_END_AT\)/.test(rel));

// ---- ⑥ 入口 ----
for (const now of DATES) {
  const live = R.rhythmLimitedEventAt(now);
  check(`${jst(now)}: ビートのイベントは期間の内の物だけ`, !live || (now >= Date.parse(live.startAt) && now < Date.parse(live.endAt)), live && live.id);
  const camp = R.rhythmEventPointCampaignAt(now);
  check(`${jst(now)}: キャンペーン(HOMEの札・5倍)は期間の内の物だけ`, !camp || now < Date.parse(camp.endAt), camp && camp.id);
}
check('HOME のジャックは開催中だけ(デバッグの強制表示を除く)', /raidJackVisible=\{\(RELEASE_FLAGS\.raidJack===true&&raidJackWindowAt\(Date\.now\(\)\)==='open'\)\|\|raidJackDebugForce\}/.test(app));
check('デバッグの強制表示は保存しない(起動すると切れている)', /const \[raidJackDebugForce, setRaidJackDebugForce\] = useState\(false\)/.test(app) && !/storeSet\([^)]*raidJackDebugForce/.test(app));
check('HOME の曲(ぱんぷきん)はハロウィン・ジャックの開催中だけ', /const halloweenNightOpen = Date\.now\(\) >= Date\.parse\(HALLOWEEN_NIGHT_START_AT\) && Date\.now\(\) < Date\.parse\(HALLOWEEN_NIGHT_END_AT\)/.test(app));
check('画面テーマ・タイトル・HOME の絵の「おまかせ」は、ハロウィンの終わりで切り替わる', /SCREEN_THEME_HALLOWEEN_UNTIL = Date\.parse\(typeof HALLOWEEN_NIGHT_END_AT/.test(bgm)
  && /now < SCREEN_THEME_HALLOWEEN_UNTIL \? 'halloween' : 'classic'/.test(bgm));
check('タイトルの絵の先読み(index.html)も同じ終わり', indexHtml.includes(`now < Date.parse('${periodById.halloween_night_2026.endAt}') ? 'halloween'`));

console.log(failed ? `終わったイベントの検査: NG ${failed}件` : '終わったイベントの検査: OK');
process.exit(failed ? 1 : 0);

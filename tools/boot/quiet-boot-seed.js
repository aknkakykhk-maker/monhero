// 起動したとたんに画面を覆うもの(イベントの会話・お詫びの配布・今日のアドバイス)を、
// 検査では「もう見た」ことにして出さないための種。
//
//   const { quietBootSeed } = require('../boot/quiet-boot-seed');
//   await page.addInitScript(quietBootSeed());   // ← 起動前に入れる
//
// 会話だけでよければ eventStorySeed() を使う。
//
// モンヒロビートのイベントには「開幕」と「閉幕とお礼」の会話があり、**閉幕は終了の時刻に
// 自動で流れる**(60-app.jsx の rhythmEventThanksStoryIdFor)。34ステップの会話が
// 画面いっぱいに出るので、実ブラウザの検査はそこで進めなくなる。
// 2026-09-20 に第2回「異世界交響祭」が終わったとき、これで6本が一度に落ちた。
//
// ★会話idを検査へ書き写さない。本体の RHYTHM_EVENT_STORY_IDS から読む。
//   書き写すと、次のイベントを足したときにまた同じことが起きる
//   (実際、各検査が第1回のidだけを直書きしていたため第2回で落ちた)。
const fs = require('fs');
const path = require('path');

const APP = path.resolve(__dirname, '..', '..', 'monster-hero/src/parts/60-app.jsx');

const readSource = () => fs.readFileSync(APP, 'utf8');

// 「const ◯◯_STORY_ID = '…';」から id を引く
const idOf = (source, name) => {
  const hit = source.match(new RegExp(`const ${name} = '([^']+)'`));
  return hit ? hit[1] : null;
};

// 本編で流す会話のid一覧(開幕・閉幕の両方)
const eventStoryIds = () => {
  const source = readSource();
  const names = (source.match(/const RHYTHM_EVENT_STORY_IDS = \[([^\]]*)\]/) || [])[1] || '';
  // `...HALLOWEEN_NIGHT_STORY_IDS` は、時刻で出る5部のお話(data/rhythm-event.js の HALLOWEEN_NIGHT_STORIES)。
  // 検査を回す時刻によっては、どれかが開幕の会話のように画面を覆うので、全部「見た」ことにする(2026-10-04)
  const halloween = fs.readFileSync(path.resolve(__dirname, '..', '..', 'monster-hero/data/rhythm-event.js'), 'utf8')
    .match(/id: '(halloween_night_2026_part\d)'/g) || [];
  // あつ・きゅうこの加入のお話の id は 17-release-changelog-login-missions.jsx にあるので、そちらも見る(2026-10-23 きゅうこの公開で、
  // お話が起動直後に流れて「話せるようになった日」の検査が止まった)
  const release = fs.readFileSync(path.resolve(__dirname, '..', '..', 'monster-hero/src/parts/17-release-changelog-login-missions.jsx'), 'utf8');
  const ids = names.split(',').map(s => s.trim()).filter(Boolean)
    .flatMap(name => name.startsWith('...') ? halloween.map(h => h.slice(5, -1)) : [idOf(source, name) || idOf(release, name)]).filter(Boolean);
  if (!ids.length) throw new Error('RHYTHM_EVENT_STORY_IDS を読めませんでした(本体の書き方が変わった可能性)');
  // イベント回想に並ぶお話(data/assistants.js の EVENT_REPLAYS)も全部見たことにする。HOME で自動で流れるお話が増えるたびに
  // ここへ足し忘れ、育成の検査2本が窓の下で押せずに落ちていた(2026-10-27。話せるようになった日・4人のタイプ・ジャック1.5部)
  const replays = fs.readFileSync(path.resolve(__dirname, '..', '..', 'monster-hero/data/assistants.js'), 'utf8')
    .match(/\{ id: '[a-z0-9_]+', date:/g) || [];
  return [...new Set([...ids, ...replays.map(h => h.slice(7, h.indexOf("'", 7)))])];
};

// 会話の既読を入れる保存キー。本体から引く(名前を変えられても検査が気づく)
const eventStoryKey = () => {
  const key = (readSource().match(/const RHYTHM_EVENT_STORY_KEY = '([^']+)'/) || [])[1];
  if (!key) throw new Error('RHYTHM_EVENT_STORY_KEY を読めませんでした');
  return key;
};

// addInitScript へそのまま渡せる形。ページの中では引数だけを使う(この外の変数は見えない)
// 公開の日に HOME で一度だけ流れるお話(タクティクスバトルの導入・HELL の「空まで届くビート」)の既読キー。
// どちらも起動直後に画面いっぱいへ出て、ショップ・バトルへ進む検査を止めた(2026-10-15・着替えの検査がタクティクスの導入で止まった)。
// ★キーは本体(17-release-changelog-login-missions.jsx)から読む。お話そのものを確かめる検査はこの種を使わない
// 既読キーと、そのキーが表すお話の id(except で外すため)
const INTRO_STORY_KEY_IDS = Object.freeze({
  BEAT_QUEST_TRAIN_INTRO_KEY: 'beat_quest_train_intro',
  TACTICS_INTRO_SEEN_KEY: 'tactics_intro',
  RHYTHM_HELL_STORY_SEEN_KEY: 'rhythm_hell_story',
  // MFバトルカードの公開のお話(2026-10-26 公開)も同じ置き方で HOME に出るので、ここで見たことにする
  CARD_BATTLE_INTRO_STORY_SEEN_KEY: 'card_battle_intro_2026',
  // 助手とおしゃべりのお話「話せるようになった日」(2026-10-14 公開)・タクティクスの「4人のタイプ」も同じ。入っていなかったので、
  // 育成の検査2本がこの窓の下で押せずに落ちていた(2026-10-27)
  ASSISTANT_CHAT_STORY_SEEN_KEY: 'assistant_chat_story',
  TACTICS_TYPES_STORY_SEEN_KEY: 'tactics_types',
  // ハロウィン・ナイトの終章の流し直し(2026-11-01)。上で終章を見たことにするので、流し直しも済んだことにする(キーは 35-raid-jack.jsx)
  RAID_JACK_ENDING_REPLAY_KEY: 'raid_jack_ending_replay',
  // 「あたらしい助手」の紹介(きき・ももすけ。69-screen-home.jsx の KikiIntroOverlay・MomosukeIntroOverlay)も HOME で画面いっぱいに出る。
  // 入っていなかったので、検査のたびに紹介が先に出ていた(2026-11-08 ビート部テンポの報告・検査部ミハリ)。
  // ★新しいお話・紹介の「見た」の印を足したら、ここへも足す。漏れは tools/boot/quiet-boot-seed-coverage-check.js が止める
  KIKI_INTRO_SEEN_KEY: 'kiki_intro',
  MOMOSUKE_INTRO_SEEN_KEY: 'momosuke_intro',
});
// 印の本体での置き場所は決めずに、parts を全部読んで探す(置き場所が変わっても読めるように・2026-11-08)
const partsSource = () => {
  const parts = path.resolve(__dirname, '..', '..', 'monster-hero/src/parts');
  return fs.readdirSync(parts).filter((f) => f.endsWith('.jsx')).sort().map((f) => fs.readFileSync(path.join(parts, f), 'utf8')).join('\n');
};
const introStoryKeys = (except = []) => {
  const src = partsSource();
  return Object.entries(INTRO_STORY_KEY_IDS).filter(([, id]) => !except.includes(id))
    .map(([name]) => (src.match(new RegExp(`const ${name} = '([^']+)'`)) || [])[1]).filter(Boolean);
};
// HOME に着いたあとで遅れて出る案内の窓(parts の `const 〇〇_HOME_NOTICE = '…'`。2026-12 はクリスマス特別編の案内)の既読 id。
// 種の中でいちばん使われている eventStorySeed に含める(2026-12-22)。前は updateNoticeSeed だけにあり、それを入れていない検査では、
//   「閉じる窓がもう無い」と見て先へ進んだあとに窓が出て、押したい所を隠していた。混んだ CI でだけ落ち、回し直すと通る形。
// ★id をここへ書き写さない。本体から読むので、これから案内が増えても、名前を 〇〇_HOME_NOTICE にすれば何も足さずに効く。
//   HOME に自動で出る窓を足して扱いを決め忘れると、tools/boot/quiet-boot-seed-coverage-check.js の⑤が止める。
// ★更新履歴の告知(update_notice_…)はここへ混ぜない(告知を見る検査がこの種を使っている)。今ある既読に足すだけで、上書きもしない。
// その窓を確かめる検査は except に id を入れる(例 tools/boot/home-notice-browser-check.js)
const homeNoticeIds = () => [...new Set([...partsSource().matchAll(/const [A-Z0-9_]+_HOME_NOTICE = '([^']+)'/g)].map((m) => m[1]))];
const homeNoticeScript = (except = []) => {
  const ids = homeNoticeIds().filter((id) => !except.includes(id));
  if (!ids.length) return '';
  return `(() => { try { const k = ${JSON.stringify(updateNoticeKey())}; let cur = []; try { cur = JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) {} localStorage.setItem(k, JSON.stringify([...new Set([...(Array.isArray(cur) ? cur : []), ...${JSON.stringify(ids)}])])); } catch (e) {} })();`;
};
// 保存がまだ無い人へ、HOME に着いたあとで順に出る窓(お詫びの配布2つ → ログインボーナス → ワンポイントアドバイス)も、混んだ CI では
//   同じ落ち方をする(2026-12-22 4倍遅い台で raid-jack-reward-browser-check がログインボーナス、feature-check がアドバイスに隠された)。
// 保存がまだ無いときだけ「済んだ」にする(検査が自分で書いた値は変えない)。その窓・配布を使う検査は except に名前を入れる
const LOGIN_BONUS_DONE = Object.freeze({ currentDay: 1, lastGrantedPeriod: '9999-12-31', totalLoginDays: 1 });
const HOME_WINDOW_MARKS = Object.freeze({
  compensation: { mh_inherited_unique_level_compensation_v1: 'true', mh_inherited_unique_level_compensation_pending_v1: 'false', mh_masu_level_cap_compensation_notice_seen_v1: 'true' },
  login_bonus: { mh_login_bonus: JSON.stringify(LOGIN_BONUS_DONE) },
  // 遠征の最初の案内と、HOME の吹き出し・NEW(2026-12-25)。案内そのものを見る検査は、先に { v: 1 } を入れておく(tools/run/expedition-tutorial-check.js)
  expedition_tutorial: { mh_expedition_tutorial_v1: JSON.stringify({ v: 1, seen: true, opened: true, home: true }) },
  daily_advice: { mh_day_reset_20261107_v1: 'true' },   // 日付のほうは、ページの中で今日を作る(下)
});
const homeWindowScript = (except = []) => {
  const marks = Object.assign({}, ...Object.entries(HOME_WINDOW_MARKS).filter(([name]) => !except.includes(name)).map(([, m]) => m));
  const advice = except.includes('daily_advice') ? '' : "put('mh_daily_masu_advice_date_v1', JSON.stringify(new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10)));";
  return `(() => { try { const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, v); }; for (const [k, v] of Object.entries(${JSON.stringify(marks)})) put(k, v); ${advice} } catch (e) {} })();`;
};
// except … そのお話を確かめる検査が、自分のお話だけは「見た」にしないための id の一覧(例 ['assistant_chat_story'])
// 「アカウント連携のおすすめ」(41-cloud-backup-ui.jsx の CloudLinkTip)も、HOME に入って2.5秒後・ほかの窓が無いときだけ出る一度きりの窓。
//   oneTimeNoticeSeed にも同じ印がある(#9661)が、eventStorySeed だけを使う検査が多く、そちらで HOME のボタンに重なって止まっていた
//   (2026-12-11 raid-jack-screen-browser-check・raid-jack-home-say-tap-check)。その窓を確かめる検査は except に 'cloud_link_tip' を入れる
//   助手からのおすすめ(CloudLinkAssistantTip・mh_cloud_link_assistant_tip_seen_v1)も同じ。確かめる検査は except に 'cloud_link_assistant_tip'
// MH_REFRESH=1 を付けて検査を回すと、公開前の新しい見た目(全画面の一新)で動かす。ふだんは何も変わらない
const REFRESH_SEED = process.env.MH_REFRESH ? "localStorage.setItem('mh_home_refresh_preview_proto', '1'); " : '';
const eventStorySeed = ({ except = [] } = {}) => ({
  content: `${homeNoticeScript(except)} ${homeWindowScript(except)} (() => { try { ${REFRESH_SEED}localStorage.setItem(${JSON.stringify(eventStoryKey())}, ${JSON.stringify(JSON.stringify(eventStoryIds().filter((id) => !except.includes(id))))}); ${introStoryKeys(except).map((k) => `localStorage.setItem(${JSON.stringify(k)}, 'true');`).join(' ')} ${except.includes('cloud_link_tip') ? '' : "if (localStorage.getItem('mh_cloud_link_tip_seen_v1') === null) localStorage.setItem('mh_cloud_link_tip_seen_v1', JSON.stringify({ v: 1, at: 1 }));"} ${except.includes('cloud_link_assistant_tip') ? '' : "if (localStorage.getItem('mh_cloud_link_assistant_tip_seen_v1') === null) localStorage.setItem('mh_cloud_link_assistant_tip_seen_v1', JSON.stringify({ v: 1, at: 1 }));"} } catch (e) {} })();`,
});

// 起動直後に画面いっぱいへ出る「一度きりの案内」。押さずに進めないので、検査では出さない。
//   ・お詫びの配布(継承固有技Lvの不具合の補償)
//   ・みゅあの「今日のマスモン」アドバイス(1日1回。日付が入っていれば出ない)
//   ・クイック・AUTO設定・裏周回の案内と誘導、MFバトルカードの🤖オートの吹き出し(2026-11-07。56-quick-guide.jsx)。
//     バトルの選び方・AUTO設定・バトル画面の上に重なって押せなくなるので、全部見たことにする。案内そのものの検査はこの種を使わない
// ★日付は本体と同じ「日本時間・朝4時区切り」(jstDayKey4。2026-11-07 から。前は端末の暦日)。ページの中で今日を作る
const quickGuideIds = () => {
  const src = fs.readFileSync(path.resolve(__dirname, '..', '..', 'monster-hero/src/parts/56-quick-guide.jsx'), 'utf8');
  const list = (src.match(/const QUICK_GUIDE_IDS = Object\.freeze\(\[([^\]]*)\]/) || [])[1] || '';
  return list.match(/'[^']+'/g)?.map((x) => x.slice(1, -1)) || [];
};
// ビートクエストの遊び方の案内(2026-12-13・39-beat-quest-guide.jsx の BEAT_QUEST_TUTORIAL_STEPS)。吹き出しと光る枠が画面に重なるので、全部見たことにする
const beatQuestTutorialIds = () => {
  const src = fs.readFileSync(path.resolve(__dirname, '..', '..', 'monster-hero/src/parts/39-beat-quest-guide.jsx'), 'utf8');
  const block = (src.match(/const BEAT_QUEST_TUTORIAL_STEPS = Object\.freeze\(\[([\s\S]*?)\n\]\);/) || [])[1] || '';
  const more = ['BEAT_QUEST_PLAY_GATE_STEPS', 'BEAT_QUEST_NOTE_STEPS'].map((n) => src.split(`const ${n} = Object.freeze([`)[1] || '').map((x) => x.split('\n]);')[0]).join('\n'); // 演奏の頭の説明と、初めて来る音符の見本
  const ids = [...`${block}\n${more}`.matchAll(/\{ id: '([a-z0-9-]+)'/g)].map((m) => m[1]);
  if (ids.length < 10) throw new Error('ビートクエストの案内の段の表(BEAT_QUEST_TUTORIAL_STEPS)が読めない。置き場所が変わったら、ここの読み先も直す');
  return [...ids, 'later-gear', 'later-train', 'later-share', 'later-tech', 'later-weapon', 'later-upgrade', 'later-lap', 'later-weekly']; // 「やってみる」の案内(装備・修行)も、見た事にする
};
// 案内を全部見た事にする: ページの始めに1回だけ置く(検査の種の後に addInitScript で足す)。種の中に段の名前を書き写すと、段が増えた時に案内が出て、最初の1回の押しが「次へ」に使われる
// 題の画面(続きがある人にも、起動ごとに1回)も出さない。題の画面を見る検査は、この後で window.__mhBeatQuestSkipOpening = false にする
const beatQuestTutorialAllSeed = () => `(() => { window.__mhBeatQuestSkipOpening = true; try { if (sessionStorage.getItem('mh_check_bq_guide')) return; sessionStorage.setItem('mh_check_bq_guide', '1'); localStorage.setItem('mh_beat_quest_open_tutorial_v2', JSON.stringify({ v: 1, seen: ${JSON.stringify(beatQuestTutorialIds())} })); } catch (e) { /* 別の窓・空のページ */ } })()`;
const ONE_TIME_NOTICE_SCRIPT = `(() => { try {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_inherited_unique_level_compensation_v1', true);
  put('mh_inherited_unique_level_compensation_pending_v1', false);
  put('mh_daily_masu_advice_date_v1', new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10));
  // 2026-11-07 の一度きりの戻し(17-release の DAY_RESET_20261107_FLAG)は、その日のうちに上の日付を前の日へ書き戻すので、助言が出てしまう。検査では済んだことにする
  put('mh_day_reset_20261107_v1', true);
  if (localStorage.getItem('mh_quick_guide_seen_v1') === null) put('mh_quick_guide_seen_v1', { v: 1, seen: ${JSON.stringify(quickGuideIds())} });
  if (localStorage.getItem('mh_quick_nudge_v1') === null) put('mh_quick_nudge_v1', { v: 1, n: 3, day: '' });
  if (localStorage.getItem('mh_beat_quest_open_tutorial_v2') === null) put('mh_beat_quest_open_tutorial_v2', { v: 1, seen: ${JSON.stringify(beatQuestTutorialIds())} });
  if (localStorage.getItem('mh_card_auto_intro_seen_v1') === null) put('mh_card_auto_intro_seen_v1', true);
  // ビートクエストのオープニング(39-beat-quest-starter.jsx・12/17)は検査では飛ばす(保存を持たないので印でなく窓の旗。見るのは beat-quest-opening-check.js)
  window.__mhBeatQuestSkipOpening = true;
  // HOME で1回だけ出る「アカウント連携のおすすめ」(41-cloud-backup-ui.jsx の CloudLinkTip・2026-12-11)。検査の途中に開いて画面を覆うので、出したことにする
  if (localStorage.getItem('mh_cloud_link_tip_seen_v1') === null) put('mh_cloud_link_tip_seen_v1', { v: 1, at: 1 });
  // 助手からのアカウント連携のおすすめ(41-cloud-backup-ui.jsx の CloudLinkAssistantTip・2026-12-13)。同じく出したことにする
  if (localStorage.getItem('mh_cloud_link_assistant_tip_seen_v1') === null) put('mh_cloud_link_assistant_tip_seen_v1', { v: 1, at: 1 });
} catch (e) {} })();`;

const oneTimeNoticeSeed = () => ({ content: ONE_TIME_NOTICE_SCRIPT });

// 更新履歴に付いている「助手の告知」(assistantNotice)を全部見たことにする種(2026-10-05)。
// 新曲などを公開した日は、起動直後に何十枚も続く告知の会話が画面を覆い、
// バトルメニューの検査がボタンを押せずに止まった(「Emerald Rush」の告知)。
// 告知そのものを確かめる検査が困らないよう、quietBootSeed には混ぜず、要る検査だけが使う。
// ★告知のidは更新履歴から読む(検査へ書き写すと、次の告知でまた止まる)
const updateNoticeIds = () => {
  const changelog = fs.readFileSync(path.resolve(__dirname, '..', '..', 'monster-hero/data/changelog.js'), 'utf8');
  // HOME に出る特別な案内の既読も同じ印に入る(クリスマス特別編の案内 XMAS_SPECIAL_HOME_NOTICE・79-screen-xmas-event.jsx)。
  //   更新履歴に id が無いので本体から読む。漏れていると、重い時に遅れて出た案内が HOME のボタンを覆って検査が押せずに止まった
  //   (2026-12-21 assistant-art-scenes-check の「HOME mua: 開けなかった」・#10391 の CI)
  return [...new Set([...(changelog.match(/update_notice_[A-Za-z0-9_]+/g) || []), ...homeNoticeIds()])];
};
const updateNoticeKey = () => {
  const src = fs.readFileSync(path.resolve(__dirname, '..', '..', 'monster-hero/src/parts/20-market-notices-help.jsx'), 'utf8');
  const key = (src.match(/const UPDATE_NOTICE_SEEN_KEY = '([^']+)'/) || [])[1];
  if (!key) throw new Error('UPDATE_NOTICE_SEEN_KEY を読めませんでした');
  return key;
};
// except … その案内を確かめる検査が、自分の案内だけは「見た」にしないための id の一覧
const updateNoticeSeed = ({ except = [] } = {}) => ({
  content: `(() => { try { localStorage.setItem(${JSON.stringify(updateNoticeKey())}, ${JSON.stringify(JSON.stringify(updateNoticeIds().filter((id) => !except.includes(id))))}); } catch (e) {} })();`,
});

// 会話も案内もまとめて黙らせる(ふつうはこれを使う)
const quietBootSeed = ({ except = [] } = {}) => ({ content: `${eventStorySeed({ except }).content}\n${ONE_TIME_NOTICE_SCRIPT}` });

// ログインボーナスを「もう受け取った」ことにする種(2026-11-07 マモリ: 日付が変わる時刻をまたぐと、ログインボーナスの窓が割りこんで
// お話を待つ検査が落ち、回し直すと通る)。lastGrantedPeriod を遠い先にしておくと、いつ回しても配られない(本体の grantLoginBonus は
// 「前回の期間以下なら配らない」)。ログインボーナスそのものを確かめる検査では使わない
const loginBonusDoneSeed = () => () => {
  try { localStorage.setItem('mh_login_bonus', JSON.stringify({ currentDay: 1, lastGrantedPeriod: '9999-12-31', totalLoginDays: 1 })); } catch {}
};

// 遠征(EXPEDITION_RELEASE)を切にして動かす種。裏でクイックを回す前の作りを見る検査だけが使う(遠征が入ると、離れたら止まり、裏の帯も出ない)。
//   ほかの種が先に入・切を決めていれば、そのまま(遠征の検査は、同じ土台で入にしている)
const expeditionOffSeed = () => ({ content: "if (typeof window.__mhExpeditionPreview !== 'boolean') window.__mhExpeditionPreview = false;" });

// 保存を見比べる検査のための、遠征の保存(mh_expedition_v1)の見方。どの画面にいても、時間のぶんは1分ごとに自分で増えるので、そこは外す。
//   ★「○周ぶん」が足された数(songLaps・songs)・受け取った回数と周・測った速さは残す。観戦や無効試合で周が増えたら、今までどおり落ちる
const expeditionWithoutTime = (raw) => { let v = null; try { v = JSON.parse(raw); } catch (_) { /* 無い・壊れているときは空と同じに見る */ } const s = (v && v.since) || {}, t = (v && v.total) || {}; return JSON.stringify([s.songs || 0, s.songLaps || 0, t.trips || 0, t.laps || 0, (v && v.pace) || {}]); };

module.exports = { beatQuestTutorialIds, beatQuestTutorialAllSeed, expeditionWithoutTime, expeditionOffSeed, homeNoticeIds, eventStoryIds, eventStoryKey, eventStorySeed, loginBonusDoneSeed, oneTimeNoticeSeed, quietBootSeed, updateNoticeSeed, INTRO_STORY_KEY_IDS, introStoryKeys, partsSource };

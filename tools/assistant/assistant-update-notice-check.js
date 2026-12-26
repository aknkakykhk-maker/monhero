#!/usr/bin/env node
// 助手の告知(assistantNotice)の種別と書き方が決まりどおりか。
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

const changelogSource = fs.readFileSync('monster-hero/data/changelog.js', 'utf8');
const assistantsSource = fs.readFileSync('monster-hero/data/assistants.js', 'utf8');
const game = fs.readFileSync('monster-hero/src/game-system.jsx', 'utf8');
const context = {};
vm.runInNewContext(`${changelogSource}\n${assistantsSource}\nthis.changelog=CHANGELOG;this.notices=ASSISTANT_UPDATE_NOTICES;this.scripts=ASSISTANT_UPDATE_NOTICE_SCRIPTS;this.assistantNoticeWithinPeriod=assistantNoticeWithinPeriod;`, context);
const changelog = context.changelog;
const notices = context.notices;
// ★enabled では絞らない(2026-09-11)。期間を決めて出す告知(イベントなど)は、
//   開催していないあいだ enabled が false になる。ここで落とすと
//   「changelog の件数と合わない」と誤って止まる。見たいのは「デバッグ用でない告知が
//   すべて changelog から生まれているか」なので、debugOnly だけで絞る
const officialNotices = notices.filter(n => n.debugOnly !== true);
const annotatedEntries = changelog.filter(entry => entry.assistantNotice);

// 更新履歴の種別。画面のタブは「更新情報」「不具合情報」の2つで、
// issue 以外はすべて更新情報へ出る(game-system.jsx の changelogEntriesOfTab)。
// ここに無い種別を書くと、画面での扱いが決まっていないまま増えてしまうので止める
// ★event / content は 2026-09-17 に足した。どちらも画面側(CHANGELOG_TYPE_LABELS)へ
//   ラベルと色を用意してあるので「扱いが決まっていない種別」ではない。
//   event は期間限定イベントの開催・閉幕用(それまで update=「改善」と表示されていた)。
const CHANGELOG_ENTRY_TYPES = ['update', 'issue', 'fix', 'feature', 'market', 'mode', 'content', 'event'];
const unknownTypes = [...new Set(changelog.map(entry => entry.type).filter(type => !CHANGELOG_ENTRY_TYPES.includes(type)))];
assert(unknownTypes.length === 0, `更新履歴に知らない種別があります: ${unknownTypes.join(', ')}`);
assert(annotatedEntries.length, 'assistantNotice 付きの更新履歴が必要です');
assert.strictEqual(officialNotices.length, annotatedEntries.length, '通常通知は changelog のメタデータからだけ生成する必要があります');
assert.strictEqual(new Set(notices.map(n => n.id)).size, notices.length, '通知IDは一意である必要があります');
// 期間を決めて出す告知(notifyFrom / notifyUntil)。開始前・終了後は出さないこと。
// これが効いていないと、公開した瞬間に「開催します」と言ってしまう
{
  const periodEntries = annotatedEntries.filter(entry => entry.assistantNotice.notifyFrom || entry.assistantNotice.notifyUntil);
  for (const entry of periodEntries) {
    const meta = entry.assistantNotice;
    const from = Date.parse(meta.notifyFrom || '');
    const until = Date.parse(meta.notifyUntil || '');
    assert(!meta.notifyFrom || Number.isFinite(from), `${meta.id}: notifyFrom が日時として読めません`);
    assert(!meta.notifyUntil || Number.isFinite(until), `${meta.id}: notifyUntil が日時として読めません`);
    if (Number.isFinite(from) && Number.isFinite(until)) assert(from < until, `${meta.id}: notifyFrom は notifyUntil より前にしてください`);
    const within = context.assistantNoticeWithinPeriod;
    assert(typeof within === 'function', 'assistantNoticeWithinPeriod が必要です');
    if (Number.isFinite(from)) {
      assert(!within(meta, from - 1), `${meta.id}: 開始の1ミリ秒前に出てはいけません`);
      assert(within(meta, from), `${meta.id}: 開始ちょうどから出す必要があります`);
    }
    if (Number.isFinite(until)) {
      assert(within(meta, until - 1), `${meta.id}: 終了の直前までは出す必要があります`);
      assert(!within(meta, until), `${meta.id}: 終了ちょうどで止める必要があります`);
    }
  }
}
// 助手ごとのセリフ。用意した告知は、助手3人ぶんそろっていること
// (助手は変えられるので、片方だけ用意すると別の助手のときに事務的な文へ落ちる)
{
  const scripts = context.scripts || {};
  for (const [noticeId, byAssistant] of Object.entries(scripts)) {
    const entry = annotatedEntries.find(e => e.assistantNotice.id === noticeId);
    assert(entry, `${noticeId}: 対応する更新履歴がありません`);
    for (const who of ['mua', 'kiki', 'momosuke']) {
      const lines = byAssistant[who];
      assert(Array.isArray(lines) && lines.length > 0, `${noticeId}: ${who} のセリフがありません`);
      assert(lines.every(line => line && typeof line.t === 'string' && line.t.trim()), `${noticeId}: ${who} に中身の無いセリフがあります`);
    }
    // 呼び方の決めごと(2026-09-11 → 2026-10-18 社長指示で更新): みゅあ・ドラは「モンビー」、ももすけは「モンビート」、ききは「モンヒロビート」
    const text = who => (byAssistant[who] || []).map(l => l.t).join('');
    if (/モンビー|モンヒロビート/.test(text('kiki'))) {
      assert(!text('kiki').includes('モンビー'), `${noticeId}: ききは正式名称「モンヒロビート」で呼びます`);
    }
  }
}
// 告知は大きい追加のときだけ(2026-09-05・ユーザー指示)。種別は market / mode / content の3つだけで、
// 「それ以外ぜんぶ」の受け皿だった feature は廃止した(あれば告知が増えすぎた頃へ戻っている)
assert(annotatedEntries.every(entry => ['market', 'mode', 'content'].includes(entry.assistantNotice.type)), '通知種別は market / mode / content だけです');
assert(!annotatedEntries.some(entry => entry.assistantNotice.type === 'feature'), "廃止した 'feature' の告知が残っています");
assert(changelog.filter(entry => entry.type === 'fix').every(entry => !entry.assistantNotice), '不具合修正(fix)を助手の告知にしてはいけません');
// 「小さな変更に付けない」の代表例。絵の追加・並び替え・横画面対応は更新履歴にだけ書く
for (const title of ['「綺季一閃」「Stay With Me」に曲の絵が付きました', '曲えらびに並び替えを足し', 'スマホを横にしても遊べるようになりました']) {
  const entry = changelog.find(e => (e.title || '').includes(title));
  assert(entry && !entry.assistantNotice, `「${title}」は告知にしない(見た目・小さな変更)`);
}
// 大きい追加の代表例には残っている
for (const id of ['update_notice_kaze_ga_soyogu_v1', 'update_notice_momosuke_join_v1', 'update_notice_monhiro_beat_preopen_v1']) {
  assert(annotatedEntries.some(entry => entry.assistantNotice.id === id && entry.assistantNotice.type === 'content'), `${id} は content の告知として残す`);
}
annotatedEntries.forEach(entry => {
  const notice = officialNotices.find(item => item.id === entry.assistantNotice.id);
  assert(notice, `${entry.title} の通知が生成されていません`);
  assert.strictEqual(notice.title, entry.title, '通知タイトルは changelog から生成する必要があります');
  assert.deepStrictEqual(Array.from(notice.pages), Array.from(entry.items), '通知本文は changelog.items から生成する必要があります');
});
assert(notices.filter(n => n.debugOnly !== true).every(n => n.id !== 'update_notice_debug_v1'), 'テスト通知を通常配信してはいけません');
assert(changelog.filter(entry => entry.type === 'issue').every(entry => !entry.assistantNotice), '通常の不具合修正を助手通知にしてはいけません');
assert(changelog.find(entry => entry.title === '転生オーラを専用画像へ変更しました' && !entry.assistantNotice), '細かな更新は通知対象外にする必要があります');

const marketNotice = officialNotices.find(n => n.id === 'update_notice_undine_yaobikuni_market_v1');
assert(marketNotice, 'ウンディーネ・ヤオビクニのマーケット通知が必要です');
assert.strictEqual(marketNotice.destination, 'market');
assert.strictEqual(marketNotice.buttonLabel, 'マーケットを見る');
const resetTicketEntry = changelog.find(entry => entry.title === 'スキルポイントリセット券を追加しました');
assert(resetTicketEntry, 'スキルポイントリセット券の更新履歴が必要です');
assert.strictEqual(resetTicketEntry.type, 'update', 'スキルポイントリセット券は更新情報へ掲載する必要があります');
assert(resetTicketEntry.items.some(item => item.includes('1000ダイヤ')), '既存の販売価格1000ダイヤを更新履歴へ掲載する必要があります');
assert.strictEqual(resetTicketEntry.assistantNotice?.type, 'market', 'マーケット新商品は market 通知にする必要があります');
const resetTicketNotice = officialNotices.find(n => n.id === resetTicketEntry.assistantNotice?.id);
assert(resetTicketNotice, 'スキルポイントリセット券のみゅあ通知が必要です');
assert.strictEqual(resetTicketNotice.destination, 'market');
assert.strictEqual(resetTicketNotice.buttonLabel, 'マーケットを見る');
const modeNotices = officialNotices.filter(n => annotatedEntries.find(entry => entry.assistantNotice.id === n.id)?.assistantNotice.type === 'mode');
assert(modeNotices.length && modeNotices.every(n => n.destination === 'battle'), 'mode 通知はバトルへ遷移する必要があります');
const contentEntry = annotatedEntries.find(entry => entry.assistantNotice.type === 'content' && entry.assistantNotice.destination);
const contentNotice = officialNotices.find(n => n.id === contentEntry.assistantNotice.id);
assert.strictEqual(contentNotice.destination, contentEntry.assistantNotice.destination, 'content の遷移先を引き継ぐ必要があります');

const noticePlannerSource = game.slice(
  game.indexOf("const UPDATE_NOTICE_SEEN_KEY = 'mh_seen_update_notices_v1';"),
  game.indexOf('const localCalendarDate =', game.indexOf("const UPDATE_NOTICE_SEEN_KEY = 'mh_seen_update_notices_v1';")),
);
const plannerContext = { ASSISTANT_UPDATE_NOTICES: officialNotices };
vm.runInNewContext(`${noticePlannerSource}\nthis.plan=planUpdateNoticesForLogin;this.normalize=normalizeSeenUpdateNoticeIds;`, plannerContext);
const planLogin = (all, seen) => {
  const result = plannerContext.plan(all, seen);
  return { queue: Array.from(result.queue), seen: Array.from(result.seen) };
};
const markConfirmed = (seen, notice) => Array.from(plannerContext.normalize([...seen, notice.id]));
const fixtureNotices = Array.from({ length: 11 }, (_, i) => ({ id: `notice_${11 - i}` }));

for (const count of [1, 2, 3]) {
  const plan = planLogin(fixtureNotices.slice(0, count), []);
  assert.deepStrictEqual(plan.queue.map(n => n.id), fixtureNotices.slice(0, count).map(n => n.id), `未読${count}件はすべて新しい順で案内する必要があります`);
  assert.deepStrictEqual(plan.seen, [], `未読${count}件を表示前に一括既読にしてはいけません`);
}

const firstLogin = planLogin(fixtureNotices.slice(1), []);
assert.deepStrictEqual(firstLogin.queue.map(n => n.id), ['notice_10', 'notice_9', 'notice_8'], '未読10件は最新3件だけを案内する必要があります');
assert.deepStrictEqual(firstLogin.seen, ['notice_7', 'notice_6', 'notice_5', 'notice_4', 'notice_3', 'notice_2', 'notice_1'], '4件目より古い未読7件は既読にする必要があります');

const afterOneConfirmed = markConfirmed(firstLogin.seen, firstLogin.queue[0]);
const resumedLogin = planLogin(fixtureNotices.slice(1), afterOneConfirmed);
assert.deepStrictEqual(resumedLogin.queue.map(n => n.id), ['notice_9', 'notice_8'], '3件のうち1件だけ確認して終了した場合は残り2件を次回表示する必要があります');
assert.strictEqual(resumedLogin.seen.length, 8, '古い7件は次回ログインでも未読へ戻してはいけません');

const allThreeConfirmed = markConfirmed(markConfirmed(afterOneConfirmed, firstLogin.queue[1]), firstLogin.queue[2]);
assert.deepStrictEqual(planLogin(fixtureNotices.slice(1), allThreeConfirmed).queue, [], '既読通知は再表示してはいけません');

// 実装予告(supersededBy)は、本物の告知が出せる状態なら出さず、既読の列へ足すだけ(2026-10-10・保存キーの意味は変えない)
{
  const withSoon = [{ id: 'real_v2' }, { id: 'other' }, { id: 'real_soon_v1', supersededBy: 'real_v2' }];
  const plan = planLogin(withSoon, []);
  assert.deepStrictEqual(plan.queue.map(n => n.id), ['real_v2', 'other'], '本物が出せるなら、実装予告は案内に並べてはいけません');
  assert.deepStrictEqual(plan.seen, ['real_soon_v1'], '出さない予告は既読の列へ足す必要があります');
  const onlySoon = planLogin([{ id: 'real_soon_v1', supersededBy: 'real_v2' }], []);
  assert.deepStrictEqual(onlySoon.queue.map(n => n.id), ['real_soon_v1'], '本物がまだ出せないなら、予告は今までどおり案内する必要があります');
  const already = planLogin(withSoon, ['real_soon_v1']);
  assert.deepStrictEqual(already.seen, ['real_soon_v1'], '既読の列を重ねて書き換えてはいけません');
  // 実データ: 公開済みの本物がある予告には、本物のidが書いてある
  const soonEntries = annotatedEntries.filter(e => e.assistantNotice && e.assistantNotice.supersededBy);
  assert(soonEntries.length >= 4, 'メロディー・クロミー/ゴースト/ユグドラシルの予告に supersededBy が必要です');
  for (const e of soonEntries) {
    assert(officialNotices.some(n => n.id === e.assistantNotice.supersededBy), `supersededBy の相手(${e.assistantNotice.supersededBy})が実在する告知である必要があります`);
  }
}
const afterNewNotice = planLogin(fixtureNotices, allThreeConfirmed);
assert.deepStrictEqual(afterNewNotice.queue.map(n => n.id), ['notice_11'], '新しい通知の追加後は新たな未読を正常に案内する必要があります');

assert(game.includes("const UPDATE_NOTICE_SEEN_KEY = 'mh_seen_update_notices_v1'"));
assert(game.includes('new Set((Array.isArray(value) ? value : [])'), '不正値の正規化と重複除去が必要です');
assert(game.includes('else await storeSet(UPDATE_NOTICE_SEEN_KEY'), '新規プレイヤーの既存通知seedが必要です');
assert(game.includes('availableUpdateNotices().map(n=>n.id)'), '新規プレイヤー向けの既存通知seedを維持する必要があります');
assert(game.includes('await storeSet(UPDATE_NOTICE_SEEN_KEY, normalizeSeenUpdateNoticeIds([...seen, current.id])'), '終了時の既読保存が必要です');
assert(!/BUILD_DATE[^\n]*ASSISTANT_UPDATE_NOTICES|ASSISTANT_UPDATE_NOTICES[^\n]*BUILD_DATE/.test(game + assistantsSource), 'BUILD_DATEと通知を連動してはいけません');
assert(game.includes("market:'BREEDER_MARKET'") && game.includes('setGameState(destinationState)'), 'マーケット通知からマーケットへ遷移する必要があります');
assert(game.includes("battle:'BATTLE_MODE_SELECT'"), 'mode 通知からバトルへ遷移する必要があります');
assert(game.includes("/^[A-Z][A-Z0-9_]*$/"), 'feature の指定遷移先だけを安全に受け付ける必要があります');
// 最後のページ: 行き先があれば「あとで」(行かずに終える)と「見に行く」(行き先へ)、無ければ「閉じる」だけ(2026-12-26 窓の部品 AssistantGuideSheet へ替えた)
{
  const at = game.indexOf('function HomeUpdateGuideOverlay('), body = game.slice(at, game.indexOf('\n}\n', at));
  assert(at >= 0 && /:notice\.destination\?\[\{label:'あとで',onClick:\(\)=>finishUpdateGuide\(\)\},\{label:notice\.buttonLabel\|\|'見に行く',kind:'go',onClick:\(\)=>finishUpdateGuide\(notice\.destination\)\}\]/.test(body), '行き先のある通知は「あとで」と「見に行く」を出し、「あとで」では画面を移らない必要があります');
  assert(/:\[\{label:'閉じる',onClick:\(\)=>finishUpdateGuide\(\)\}\]/.test(body), '行き先の無い通知は「閉じる」だけを出す必要があります');
}
console.log('assistant update notice check: OK');

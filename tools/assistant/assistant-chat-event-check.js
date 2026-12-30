// 助手とおしゃべりで「いまのイベントの倍率・期間・報酬・どこで見られるか」に答えるための材料が、毎回そろって渡るかを確かめる(2026-12-19)。
//   きっかけ: 社長「クリスマスイベントの経験値・ダイヤは何倍？7倍？」に、あつが「ヘルプに書いてないから確かめられない」としか言えなかった。
//   中継役(supabase/functions/assistant-chat/core.js)の組み立てと、ヘルプから作る知識(monster-hero/data/assistant-chat-digest.json)だけを見る。
//   Claude は呼ばない(本物の返事は、窓口が中継役を配り直したあとに確かめる)。
//   node tools/assistant/assistant-chat-event-check.js            検査
//   node tools/assistant/assistant-chat-event-check.js --record   10問の結果を docs/progress/assistant-chat-event-2026-12-19/QUESTIONS.md に書く
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..', '..');
const CORE = path.join(root, 'supabase', 'functions', 'assistant-chat', 'core.js');
const DIGEST = JSON.parse(fs.readFileSync(path.join(root, 'monster-hero', 'data', 'assistant-chat-digest.json'), 'utf8'));
const RECORD = path.join(root, 'docs', 'progress', 'assistant-chat-event-2026-12-19', 'QUESTIONS.md');

let failed = 0;
const check = (label, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${label}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

// 同じ種類の質問 10 問(いまのイベントの報酬・倍率・期間・どこで見られるか)
const QUESTIONS = [
  'クリスマスイベントの経験値・ダイヤは何倍？7倍？',
  'ストーリーが見られないからイベントページが見られない。ボーナスってどうなってるの？',
  'いまやってるイベントって何？いつまで？',
  'クリスマスイベントっていつから始まったの？',
  'モンヒロビートのビートPは今いくつ倍？',
  'MFバトルカードのイベントボーナスは？',
  'クイックで周回したらダイヤ増える？イベント中だけ？',
  'イベントの倍率ってどこで見られる？',
  '事件簿を読まないとボーナスもらえない？',
  'クリスマスイベントはもう終わった？',
];
// 毎回渡す部分(system)に入っていなければならない行(数字は実データから作った行と同じ。ここで書き写すのは照らし合わせのため)
const MUST = [
  ['期間', /・期間: \d{4}\/11\/28\(土\) 10:00 〜 12\/31\(木\) 3:59/],
  ['モンヒロビート 5倍', /・モンヒロビート: ビートPと、曲で遠征にたまる周が5倍\(11\/30\(月\) 0:00 〜 12\/31\(木\) 3:59\)/],
  ['MFバトルカード 1.5倍', /・MFバトルカード: [^\n]*1\.5倍/],
  ['モンヒロバトル 経験値とダイヤ 1.5倍', /・モンヒロバトル: 経験値とダイヤが1\.5倍/],
  ['見られる場所', /・見られる場所: HOMEの「聖夜の名探偵」の「ボーナス」タブ/],
  ['作らない・ネタバレの決まり', /書いていない倍率\(7倍など\)[^\n]*作らない[^\n]*ネタバレ/],
  ['開催中・予告・終了はいまの日時と比べる', /開催中か、まだ始まっていない\(予告\)か、終わったかは[^\n]*いまの日時/],
];

(async () => {
  const core = await import(CORE);
  const ctx = { playerName: 'テスト', callName: 'キミ', bondLevel: 3, bondTitle: 'なかよし' };
  const sys = core.buildSystem(DIGEST, 'atsu').map(b => b.text).join('\n');
  for (const [label, re] of MUST) check(`毎回渡す知識に「${label}」がある`, re.test(sys));
  check('決まりの「今の日付は知らない」が、いまの日時だけは使ってよいに変わっている', /今の日付と時刻だけは <system-reminder> の「いまの日時」を使ってよい/.test(sys) && !/今の日付や時刻など、今の情報は知らない/.test(sys));
  // 物語の中身が入っていない(知識の表は倍率・期間・場所だけ)
  const sec = sys.slice(sys.indexOf('イベントの期間と倍率'), sys.indexOf('決まり: イベントの倍率'));
  check('イベントの表に物語の中身(犯人・死・事件の場面)が入っていない', sec.length > 0 && !/犯人|死|殺|鐘が十三/.test(sec), sec.slice(0, 80));
  // いまの日時(日本時間)が毎回の情報に付く。予告・開催中・終了の3つの時刻で
  const times = [
    ['予告(始まる前)', Date.parse('2026-11-27T20:00:00+09:00'), /2026\/11\/27\(金\) 20:00/],
    ['開催中', Date.parse('2026-12-20T03:05:00+09:00'), /2026\/12\/20\(日\) 3:05/],
    ['終了(終わったあと)', Date.parse('2026-12-31T04:00:00+09:00'), /2026\/12\/31\(木\) 4:00/],
  ];
  for (const [label, now, re] of times) {
    const dyn = core.dynamicText(ctx, [], '', now);
    check(`毎回の情報に、いまの日時(日本時間)が付く: ${label}`, /いまの日時\(日本時間\): /.test(dyn) && re.test(dyn), dyn.split('\n').find(l => l.startsWith('いまの日時')) || '');
  }
  check('いまの日時を渡さないときは、呼んだ時刻が付く', /いまの日時\(日本時間\): \d{4}\//.test(core.dynamicText(ctx, [])));
  // 10問: どれも、毎回渡す表で答えられる。イベントの言葉を含む質問は、クリスマスイベントのヘルプ項目も選ばれる
  const rows = [];
  for (const q of QUESTIONS) {
    const picked = core.selectHelpTopics(DIGEST, q).map(t => t.id);
    rows.push({ q, picked });
  }
  const xmasPicked = rows.filter(r => r.picked.includes('basics/xmas-event')).length;
  // イベントが終わると、ヘルプの項目はまとめから外れる(help.js の unreleasedFlag:'xmasEnded')。終わった後は、開催中の書き方の項目が1つも選ばれないことを見る
  if (Date.now() < Date.parse('2026-12-31T04:00:00+09:00')) check('10問のうち、クリスマスイベントのヘルプ項目が選ばれるのが6問以上(表は毎回渡るので、選ばれなくても答えられる)', xmasPicked >= 6, `${xmasPicked}/10`);
  else check('イベントが終わった後は、開催中のヘルプ項目を渡さない(期間と倍率の表だけで答える)', xmasPicked === 0, `${xmasPicked}/10`);
  if (process.argv.includes('--record')) {
    const table = (sec.match(/^・.*$/gm) || []).join('\n');
    const md = [
      '# 助手とおしゃべり: いまのイベントの質問 10 問(2026-12-19)',
      '',
      '`node tools/assistant/assistant-chat-event-check.js --record` で作り直す。Claude は呼ばず、中継役が組み立てる材料だけを見る。',
      '本物の返事は、窓口が中継役(assistant-chat)を配り直したあとに、あつへ同じ質問をして確かめる。',
      '',
      '## 毎回渡る表(実データから作る・ヘルプの表と同じ行)',
      '',
      '```',
      table,
      '```',
      '',
      '毎回の情報には「いまの日時(日本時間)」が付き、助手は期間と比べて「開催中・予告・終了」を言う。',
      '',
      '## 10 問',
      '',
      '| # | 質問 | 選ばれるヘルプの項目(上位) | 表から言える答え |',
      '| --- | --- | --- | --- |',
      ...rows.map((r, i) => `| ${i + 1} | ${r.q} | ${r.picked.join('・') || '(なし・表だけで答える)'} | ${ANSWERS[i]} |`),
      '',
    ].join('\n');
    fs.mkdirSync(path.dirname(RECORD), { recursive: true });
    fs.writeFileSync(RECORD, md);
    console.log(`書いた: ${path.relative(root, RECORD)}`);
  }
  console.log(failed ? `\nNG: ${failed} 件` : '\nOK: いまのイベントの倍率・期間・場所を、毎回の知識といまの日時で答えられる材料がそろっている');
  process.exit(failed ? 1 : 0);
})();

// 表から言える答え(記録用。助手の口調ではなく中身だけ)
const ANSWERS = [
  '7倍ではない。モンヒロバトルの経験値とダイヤは1.5倍(期間中)',
  'お話を読んでいなくてもボーナスはかかる。ビート5倍・カード1.5倍・バトル1.5倍。ヘルプのクリスマスイベントの頁でも見られる',
  'クリスマスイベント『聖夜の名探偵』。12/31(木) 3:59 まで(いまの日時と比べて開催中と言う)',
  '11/28(土) 10:00 から',
  'ビートPと、曲で遠征にたまる周が5倍(11/30 0:00 〜 12/31 3:59)',
  '対戦のビートP・カードランクの経験値・遠征にたまる周が1.5倍',
  'モンヒロバトルの経験値とダイヤが1.5倍。期間中だけ',
  'HOMEの「聖夜の名探偵」の「ボーナス」タブと、ヘルプのクリスマスイベントの頁',
  '読まなくてもかかる',
  'いまの日時と期間(〜12/31 3:59)を比べて答える(12/20 なら開催中)',
];

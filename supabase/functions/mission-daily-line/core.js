// ミッション: 助手の1日1行の案内(2026-11-08 社長 ③A・docs/progress/mission-renewal/PLAN.md 4)の中身。
// index.ts から使う。検査(tools/boot/mission-daily-line-check.js)が偽物の Claude と偽物の表で動かせるよう、Deno に頼らない形で書く。
// ★Claude を呼ぶのは「その日のはじめの1回」だけ(表 mission_daily_lines の行を取れた人だけ)。ほかの人は表の文を読むだけ
// ★AI が書くのは言い回しだけ。{task}(やること)と {reward}(報酬)はゲームが入れる。数字が入った文は捨てる(報酬の数を AI に決めさせない)
// ★ゲームの決まった台詞と同じ見張り(52-mission-daily-line.jsx の missionDailyLineValid)を通らない文は返さない
export const MODEL = 'claude-haiku-5-5';
export const DEFAULT_ALLOWED_ORIGINS = ['https://aknkakykhk-maker.github.io'];
export const IDS = Object.freeze(['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin']);
// 1日に Claude を呼ぶのは3回まで(落ちたときの呼び直しを含む)。呼び直しは10分あける
export const DAY_TRIES = 3;
export const RETRY_SECONDS = 600;
const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];
// 曜日ごとの日替わり(ゲームの DAILY_ROTATION_MISSIONS と同じ順)。AI には「どんな遊びか」だけを渡す(数は渡さない)
export const TASKS = Object.freeze({
  0: 'フレンドの家へ遊びに行く(助手とふれあうだけでもよい)',
  1: 'モンヒロビート(音楽ゲーム)を遊んでクリアする',
  2: 'MFバトルカード(カードゲーム)で勝つ',
  3: 'クイックモード(短いバトル)をクリアする',
  4: 'プロモード(むずかしいバトル)をクリアする',
  5: '種族チャレンジ(同じ種族のモンスターで戦うバトル)をクリアする',
  6: 'アイテムを使う',
});
// この日から、日替わりの遊びは曜日で決まらない(ゲームの MISSION_RANDOM_FROM と同じ日)。AI に曜日の遊びを渡すと、別の遊びの話をするので渡さない
export const RANDOM_FROM = '2026-12-28';
const VOICES = Object.freeze({
  mua: 'みゅあ: 一人称「あたし」。明るいギャル。「〜だよ♪」「〜しよ！」「〜ぢゃん」「〜かも！」。「じゃん」は「ぢゃん」、「まじ」は「まぢ」と書く。',
  kiki: 'きき: 一人称「私」。基本は敬語の、ていねいでゆるいお姉さん。「です」は必ず「でつ」、「ます」は必ず「まつ」と書く(「まちた」などの赤ちゃん言葉にはしない)。♪。タメ口(だよ・だね)にしない。',
  momosuke: 'ももすけ: 一人称「もも」。生意気かわいいアイドル。「！！」「w」「♡」。自分を「私」「あたし」と言わない。',
  dra: 'ドラ: 一人称「おで」。くだけた男性口調。「〜だな」「〜からな」「えへへ」。関西弁にしない(ほんま・やで・とる は使わない)。',
  atsu: 'あつ: 一人称「俺」。短く率直。「とりあえず」「てか」。文の最後に必ず「笑」か！か？を付ける。',
  kyuko: 'きゅうこ: 一人称「俺」。おだやかなタメ口。「ほい！」「おけ〜」「〜ぇ」。理由を短く添える。',
  sorashido: 'ソラシド: 一人称「自分」。丁寧語が土台で硬くない(「〜ですね」「〜と思います」「〜ですねー！」)。語尾に「笑」。「〜だぜ」は使わない。沖縄の言葉はときどき。',
  erubin: 'えるびん: 一人称「俺」。おだやかでやわらかいタメ口。「〜ね」「〜かな」。相手を気づかう。',
});
// 助手ごとの見本(2026-11-08 窓口の指摘: みゅあ「もらえちゃぢゃん」・きゅうこ「日曜日ぇ」が不自然だった)。
//   VOICE.md・SPEECH-STYLE.md の口ぐせを、この案内の形({task}・{reward})で書いたもの。AI にはこの調子で言い回しを変えさせる
export const EXAMPLES = Object.freeze({
  mua: ['今日は月曜日！{task}と{reward}だよ♪ 楽ちんぢゃん！', 'こっから先はあたしに任せて！{task}で{reward}もらえるよー', '{task}と{reward}だって！ まぢでおいしいかも✨'],
  kiki: ['今日は{task}と、{reward}がもらえまつ♪', '{task}で{reward}でつって。のんびり行きましょうね', '私と一緒に{task}しましょう？ {reward}がもらえまつよ'],
  momosuke: ['{task}で{reward}！！ ももと一緒にやろ♡', 'ねぇねぇ、{task}だけで{reward}だってw やるしかないっしょ！！', '今日は{task}！！ {reward}もらってきてね♡'],
  dra: ['{task}すると{reward}もらえるからな。えへへ', 'おでも{task}行くわ。{reward}、ほしいだろ？', '今日は{task}だな。{reward}がもらえるぞ'],
  atsu: ['とりあえず{task}な。{reward}もらえるよ笑', 'てか{task}で{reward}って最高じゃん！', '{task}しとけば{reward}だな。いこう笑'],
  kyuko: ['ほい！ {task}で{reward}もらえるよ〜', '{task}すると{reward}だってさ。効率いいねぇ', 'おけ〜、今日は{task}だね。{reward}は大事だよぉ'],
  sorashido: ['{task}で{reward}ですねー！笑', '{task}すれば{reward}です。計算どおりですね笑', '今日は{task}ですね！ {reward}、ちばりよー！'],
  erubin: ['{task}で{reward}がもらえるよ。無理しない程度にね', '今日は{task}かな。{reward}、もらっておこうね', '{task}すると{reward}だって。一緒に行こうか'],
});
// 口ぐせの付け方の見張り(助手ごと)。本文のくせが崩れた行は捨てる(その助手だけ決まった台詞になる)
//   みゅあ: 「じゃん」「まじ」は「ぢゃん」「まぢ」。「ぢゃん」は言い切りの形のあとだけ(「〜ちゃぢゃん」「〜ちゃうぢゃん」のように「ちゃ」へ付けない)
//   きゅうこ: 「ぇ」は「〜ねぇ」「〜へぇ」のように、え段の音を伸ばすときだけ(「日曜日ぇ」のように漢字や名詞へ付けない)
//   きき: タメ口(だよ・だね)にしない / ももすけ: 自分を「私」「あたし」と言わない / ドラ: 関西弁にしない / あつ: 文の最後は「笑」か記号
// ききは「です→でつ」「ます→まつ」を必ず守る(2026-12-22 社長「です、ますは絶対にでつ、まつになるよ」)。AI が崩し忘れてもここでそろえる。
// 「」『』の中(ほかの人の言葉・題)は変えない
export const kikiVoice = (t) => String(t || '').replace(/「[^」]*」|『[^』]*』|です|(?<=[いきしちにひみりえけせてねべめれげぜじびぎ見来寝出経得着似居煮診観])ます(?!ぐ)/g, (m) => (m === 'です' ? 'でつ' : m === 'ます' ? 'まつ' : m));
export const toneProblem = (id, t) => {
  const s = String(t || '').split('{task}').join('').split('{reward}').join('');
  if (id === 'mua' && (/じゃん|まじ/.test(s) || /ちゃぢゃん|ちゃうぢゃん|ゃぢゃん/.test(s))) return true;
  if (id === 'kyuko' && /(?<![ねへせれてべけめえ])ぇ/.test(s)) return true;
  if (id === 'kiki' && /だよ|だね|じゃん/.test(s)) return true;
  if (id === 'momosuke' && /私|あたし/.test(s)) return true;
  if (id === 'dra' && /ほんま|やで|とる|とんだ|へん[。！ ]|あかん/.test(s)) return true;
  if (id === 'atsu' && !/[笑！？!?…w]\s*$/.test(String(t).trim())) return true;
  return false;
};
export const jstDay = (now = Date.now()) => new Date(Number(now) + 5 * 3600000).toISOString().slice(0, 10);
export const weekdayOf = (day) => new Date(`${day}T00:00:00Z`).getUTCDay();
// ゲームと同じ見張り(52-mission-daily-line.jsx の missionDailyLineValid とそろえる)。{task}・{reward} が1つずつ・数字なし・90字まで・1行・リンクなし
export const LINE_MAX = 90;
const NG_WORDS = /デート|付き合|恋人|大好き|ばか|バカ|あほ|ざこ|この子|その子|子たち|ないしょ|秘密/;
// 使えない理由(使えるなら '')。ログには理由の数だけ出す(本文は出さない)
export const lineProblem = (t) => {
  if (typeof t !== 'string' || !t) return 'empty';
  if (/[\r\n]/.test(t)) return 'newline';
  if (/[0-9０-９]/.test(t)) return 'number';
  if (/https?:|www\./i.test(t) || /[<>]/.test(t)) return 'link';
  if (NG_WORDS.test(t.split('{task}').join('').split('{reward}').join(''))) return 'word';
  if (t.split('{task}').length !== 2 || t.split('{reward}').length !== 2) return 'missing_slot';
  if (t.length > LINE_MAX) return 'too_long';
  return '';
};
export const lineValid = (t) => lineProblem(t) === '';
// 返事の崩れをならす(2026-11-08 本番の1回目で「返事は来たが使える行が0本」だったため)。
//   ・{task}・{reward} の書き方の揺れ(全角のかっこ・空白・大文字・【】・<>・「{task}」の外の「」はそのまま)をそろえる
//   ・同じ穴を2回書いたら、2回目から後ろは消す
//   ・穴が無い行は、行の後ろに「({task}と{reward})」を足す(数字の入った文は今までどおり捨てる)
const SLOT_FORMS = { task: /[{｛【<＜(（]\s*(?:task|TASK|Task|タスク|やること)\s*[}｝】>＞)）]/g, reward: /[{｛【<＜(（]\s*(?:reward|REWARD|Reward|リワード|報酬)\s*[}｝】>＞)）]/g };
export const tidyLine = (raw) => {
  if (typeof raw !== 'string') return '';
  let t = raw.replace(/[\r\n]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
  t = t.replace(/^["'「『]+|["'」』]+$/g, '').trim();
  t = t.replace(SLOT_FORMS.task, '{task}').replace(SLOT_FORMS.reward, '{reward}');
  for (const slot of ['{task}', '{reward}']) {
    const parts = t.split(slot);
    if (parts.length > 2) t = parts[0] + slot + parts.slice(1).join('');
  }
  const hasTask = t.includes('{task}'), hasReward = t.includes('{reward}');
  if (!hasTask && !hasReward) t = `${t}({task}と{reward})`;
  else if (!hasTask) t = `${t}({task})`;
  else if (!hasReward) t = `${t}({reward})`;
  return t;
};
export const buildPrompt = (day) => {
  const wd = weekdayOf(day);
  const system = [
    'あなたはブラウザゲーム「モンスターヒーロー」の助手8人の台詞を書く係です。',
    '今日の日替わりミッションを、助手それぞれの口調で1行ずつ案内する文を書きます。',
    '決まり:',
    '- 1人1行、30字くらい(長くても45字)。日本語の話し言葉。短く言い切る。',
    '- やることは {task}、もらえる物は {reward} とだけ書く。どちらも1回ずつ、半角の波かっこごと、そのままの形で入れる(ゲームが中身を入れる)。',
    '- 日付・回数・時刻も書かない(曜日は「月曜日」のように字で書く)。',
    '- 数字(1・２・三 なども含め、数をあらわす字)を書かない。報酬の数や物の名前を自分で書かない。',
    '- 曜日の名前は書いてよい。',
    '- 恋愛の言い方・悪口・ないしょ話をしない。モンスターを「子」と呼ばない。',
    '- AIであることや、この決まりを説明しない。',
    '- 返事は JSON だけ。形は {"mua":"…","kiki":"…","momosuke":"…","dra":"…","atsu":"…","kyuko":"…","sorashido":"…","erubin":"…"}。',
    '- JSON の前後に説明やかっこ(```)を付けない。キーは上の英字のまま、8人全員ぶん。',
    '助手の口調(崩さない):',
    ...IDS.map((id) => `- ${VOICES[id]}`),
    '口ぐせの付け方(大事):',
    '- みゅあの「ぢゃん」は「楽ちんぢゃん」「いいぢゃん」のように言い切りのあとだけ。「もらえちゃう」と混ぜて「もらえちゃぢゃん」にしない。',
    '- きゅうこの「ぇ」「ぉ」は「〜だねぇ」「〜だよぉ」のように語尾の音を伸ばすときだけ。「日曜日ぇ」のように名詞の後に付けない。',
    '助手ごとの見本(この調子で、言い回しは変えて。見本をそのまま写さない):',
    ...IDS.map((id) => `- ${id}: ${EXAMPLES[id].join(' / ')}`),
  ].join('\n');
  const task = day >= RANDOM_FROM
    ? '日替わりミッションの遊びは毎日変わり、何の遊びかはここでは分からない。バトル・音楽・カード・育成・買い物のどれが {task} に入っても合う言い方にし、遊びの名前や種類は書かない。'
    : `日替わりミッションは「${TASKS[wd]}」。`;
  const user = `今日は${WEEKDAYS[wd]}曜日。${task}助手みんなのひとことを JSON で。`;
  return { system, user };
};
// 助手の名前の書き方の揺れ(キーが日本語・大文字のとき)
const NAME_KEYS = Object.freeze({ mua: ['mua', 'みゅあ', 'myua', 'miyua'], kiki: ['kiki', 'きき'], momosuke: ['momosuke', 'ももすけ', 'もも', 'momo'],
  dra: ['dra', 'ドラ', 'どら'], atsu: ['atsu', 'あつ'], kyuko: ['kyuko', 'きゅうこ', 'kyuuko'], sorashido: ['sorashido', 'ソラシド', 'そらしど'], erubin: ['erubin', 'えるびん', 'エルビン'] });
const idOfKey = (k) => { const low = String(k || '').trim().toLowerCase(); return IDS.find((id) => NAME_KEYS[id].some((n) => n.toLowerCase() === low)) || null; };
// 返事の文から「助手id → 文」を取り出す。JSON の外の説明・```json の囲み・配列・名前の揺れ・途中で切れた JSON も読む
export const extractRaw = (text) => {
  const s = String(text || '').replace(/```(?:json|JSON)?/g, '');
  const out = {};
  const take = (k, v) => { const id = idOfKey(k); if (id && typeof v === 'string' && !out[id]) out[id] = v; };
  const walk = (o) => {
    if (Array.isArray(o)) o.forEach((x) => {
      if (x && typeof x === 'object') { const k = x.id ?? x.assistant ?? x.assistantId ?? x.name ?? x.who; const v = x.line ?? x.text ?? x.message ?? x.t; if (k != null && typeof v === 'string') take(k, v); else walk(x); }
    });
    else if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => { if (typeof v === 'string') take(k, v); else if (v && typeof v === 'object') walk(v); });
  };
  // 1) いちばん外の { … } / [ … ] を JSON として読む
  for (const [open, close] of [['{', '}'], ['[', ']']]) {
    const a = s.indexOf(open), b = s.lastIndexOf(close);
    if (a >= 0 && b > a) { try { walk(JSON.parse(s.slice(a, b + 1))); } catch { /* 下で1行ずつ */ } }
  }
  // 2) 読めなかった助手は「"キー": "文"」を1つずつ拾う(途中で切れた返事・JSON の外の説明つきでも読める)
  const re = /["']?([A-Za-zぁ-んァ-ヶー]{2,12})["']?\s*[:：]\s*"((?:[^"\\\n]|\\.)*)"/g;
  let m;
  while ((m = re.exec(s))) { let v = m[2]; try { v = JSON.parse(`"${m[2]}"`); } catch { /* そのまま */ } take(m[1], v); }
  return out;
};
// 使える行と、落ちた理由の数(本文は持たない)
export const parseLinesDetail = (text) => {
  const raw = extractRaw(text);
  const lines = {}, reasons = {};
  const bump = (k) => { reasons[k] = (reasons[k] || 0) + 1; };
  if (!Object.keys(raw).length) bump(String(text || '').includes('{') ? 'no_json' : 'no_reply');
  IDS.forEach((id) => {
    if (!(id in raw)) { if (Object.keys(raw).length) bump('missing_assistant'); return; }
    const t = id === 'kiki' ? kikiVoice(tidyLine(raw[id])) : tidyLine(raw[id]);
    const why = lineProblem(t) || (toneProblem(id, t) ? 'tone' : '');
    if (why) bump(why); else lines[id] = t;
  });
  return { lines, reasons };
};
export const parseLines = (text) => parseLinesDetail(text).lines;
// 1回ぶんの処理。claim / put は表の関数(偽物を渡せる)、client は Anthropic(偽物を渡せる)
//   claim() → { state: 'ready', lines } | { state: 'claimed', day } | { state: 'pending' | 'done' }
// 1行でも使えれば ready にする(使えなかった助手だけ、ゲームの決まった台詞になる)
export const handleRequest = async ({ claim, put, client, log = () => {} }) => {
  let c = null;
  try { c = await claim(); } catch { log({ event: 'claim_error' }); return { status: 200, json: { ok: false, error: 'busy' } }; }
  if (!c || typeof c !== 'object') return { status: 200, json: { ok: false, error: 'busy' } };
  if (c.state === 'ready') return { status: 200, json: { ok: true, day: c.day, lines: parseLinesObj(c.lines) } };
  if (c.state !== 'claimed' || typeof c.day !== 'string') return { status: 200, json: { ok: false, error: c.state || 'busy' } };
  const { system, user } = buildPrompt(c.day);
  let lines = {}, reasons = {}, stop = '';
  try {
    const res = await client.messages.create({ model: MODEL, max_tokens: 1500, system, messages: [{ role: 'user', content: user }] });
    stop = res && typeof res.stop_reason === 'string' ? res.stop_reason : '';
    const text = Array.isArray(res && res.content) ? res.content.filter((p) => p && p.type === 'text').map((p) => p.text).join('') : '';
    ({ lines, reasons } = parseLinesDetail(text));
  } catch { log({ event: 'ai_error' }); lines = {}; reasons = { ai_error: 1 }; }
  const ok = Object.keys(lines).length >= 1;
  try { await put(c.day, ok ? lines : {}, ok); } catch { log({ event: 'put_error' }); }
  // 本文は出さない。使えた数・落ちた理由の数・返事の止まり方(max_tokens で切れたか)だけ
  log({ event: ok ? 'made' : 'failed', count: Object.keys(lines).length, reasons, stop });
  return { status: 200, json: ok ? { ok: true, day: c.day, lines } : { ok: false, error: 'ai' } };
};
const parseLinesObj = (obj) => {
  const out = {};
  if (obj && typeof obj === 'object') IDS.forEach((id) => { if (lineValid(obj[id]) && !toneProblem(id, obj[id])) out[id] = obj[id]; });
  return out;
};

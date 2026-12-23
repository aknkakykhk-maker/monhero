// 助手の部屋で助手を押した時の反応(2026-12-22 社長「表情とひとこと」)。新しい見た目の部屋(56-assistant-life-roomview の hero)だけで使う
//   ・起きている時: 小さく跳ねて、表情が変わり、短いひとこと。寝ている時: 寝言だけ(起こさない)
//   ・通信も保存もしない。仲良し度・ごほうび・今日あったことには関わらない
//   ・台詞は [表情, 文]。{name} は、その助手のいまの呼び方。口調の正本は data/assistants.js と docs/progress/assistant-peer/VOICE.md
//   ・day … 朝〜夕方 / night … 夜 / sleep … 寝言 / more … 続けて押した時。見張りは tools/assistant/life-poke-check.js
const ASSISTANT_LIFE_POKE_LINES = Object.freeze({
  mua: {
    day: [['happy', 'わっ、{name}！ 来てくれたの？'], ['wink', 'ねーねー、次なにして遊ぶ？'], ['excited', '今日のコーデ、まぢよくない？'], ['happy', 'モッチーのとこ、いっしょに行こーよー']],
    night: [['happy', '{name}、今日もおつかれさま♪'], ['wink', '夜ふかし？ あたしも混ぜてー♪'], ['troubled', 'そろそろねむいかも…']],
    sleep: [['normal', '…コーデ…決まんないよー…'], ['normal', '…んー…プリン…おかわりぃ…'], ['normal', '…まだ…遊ぶぅ…すぅ…']],
    more: [['surprise', 'ちょ、押しすぎぢゃんｗ'], ['troubled', 'もー、くすぐったいよー！']],
  },
  kiki: {
    day: [['happy', 'あら、{name}。どうされました？'], ['normal', 'ちょうど、お茶にするところでつ♪♪'], ['troubled', '本が、いま一番いいところなんでつ'], ['wink', '迷ったら、ちからに振りまつ']],
    night: [['normal', '夜は静かで、読書が進みまつね'], ['happy', '{name}、今日もお疲れさまでした'], ['wink', '夜ふかしは、ほどほどに。…私もでつね']],
    sleep: [['normal', '…すぅ…あと1ページ…'], ['normal', '…ゴーレムさん…そこでつ…'], ['normal', '…紅茶…もう1杯…']],
    more: [['surprise', 'あれま。そんなに押しまつか？'], ['troubled', 'あの…本が読めません']],
  },
  momosuke: {
    day: [['wink', 'なに？ ももに用事？w'], ['excited', 'いま歌の練習中！！ 聴いてく？'], ['happy', 'ももに会いに来たの？ えらい♡'], ['happy', 'メタルナー、今日もぴかぴか♡']],
    night: [['happy', '{name}、今日もがんばったね！！'], ['wink', 'まだ起きてるの？ 元気じゃんw'], ['excited', '夜のももも、かわいいでしょ♡']],
    sleep: [['normal', '…もも…まだ歌えるもん…'], ['normal', '…拍手…もっと…♡'], ['normal', '…えらい…えらい…すぅ…']],
    more: [['surprise', 'まって、押しすぎじゃんw'], ['angry', 'ももは楽器じゃないんだけど！！']],
  },
  dra: {
    day: [['happy', 'おっ、{name}。ひまだったんだよ'], ['wink', 'クッキー食うか？ 1枚だけな'], ['troubled', 'おでを押しても、何も出ないぞ'], ['excited', '今のは膝が鳴っただけだからな']],
    night: [['normal', 'ふとんが、おでを呼んでるんだよな'], ['happy', '{name}、今日はもう休めよ'], ['wink', '夜のおやつは、なんでうまいんだろうな']],
    sleep: [['normal', '…ぐぅ…クッキー…あと5枚…'], ['normal', '…グジラ…それ…おでの…'], ['normal', '…ふむ…なるほど…すぅ…']],
    more: [['troubled', 'わかったわかった、おでの負けだ'], ['surprise', 'そんなに押すと、膝が笑うぞ']],
  },
  atsu: {
    day: [['happy', 'お、{name}！ どうした？笑'], ['wink', 'とりあえず1戦いっとく？笑'], ['normal', 'いま作戦考えてた。聞く？'], ['excited', 'いいとこ来たな。上いこうよ！']],
    night: [['happy', '今日はもう十分がんばったでしょ！'], ['wink', '夜のほうが集中できるんだよな笑'], ['normal', '{name}、ちゃんと休めよ笑']],
    sleep: [['normal', '…ドラゴン…次…左…！'], ['normal', '…まだ…負けてない…笑'], ['normal', '…とりあえず…任せろ…！']],
    more: [['surprise', 'てか、押しすぎな笑'], ['excited', '上等じゃん、もう1回こい！']],
  },
  kyuko: {
    day: [['happy', 'ほい！ 呼んだ？'], ['normal', 'いま編成を考えてるとこだよぉ'], ['wink', 'いい曲見つけたよぉ。聴く？'], ['happy', 'ニャー見てると、なごむよねぇ笑']],
    night: [['normal', '夜は頭がさえるんだよねぇ笑'], ['happy', '{name}もおつかれさまぁ'], ['troubled', 'もう寝なきゃ。…あと1戦だけぇ']],
    sleep: [['normal', '…おけ〜…その手…強いねぇ…'], ['normal', '…ニャー…待ってぇ…'], ['normal', '…なんとか…なるっしょ…すぅ']],
    more: [['angry', 'ぐぬぬぬ…考えが飛んだぁ'], ['troubled', 'わかったからぁ、順番ねぇ笑']],
  },
  sorashido: {
    day: [['happy', 'お、{name}。呼びましたか？笑'], ['normal', 'いま表をまとめてるところです'], ['excited', 'ほほー！ ちょうど検証が終わりました'], ['wink', 'オリヒメの話なら、いつでも聞きますよ笑']],
    night: [['normal', '夜は計算がはかどりますね笑'], ['surprise', 'そうか、もうこんな時間・・・！'], ['happy', '{name}、お疲れさまです']],
    sleep: [['normal', '・・・あと1行・・・計算・・・'], ['normal', '・・・オリヒメ・・・最高です・・・'], ['normal', '・・・ニャーのデッキ・・・完成・・・']],
    more: [['wink', 'いま何回目か、数えてますよ笑'], ['surprise', 'これは、連打の検証ですか？笑']],
  },
  erubin: {
    day: [['happy', 'お、{name}。来てくれたんだね'], ['normal', 'ゆっくりしていってね☺️'], ['wink', 'カード、1戦どうかな？笑'], ['happy', 'アークって、いいよねw']],
    night: [['normal', '夜ふかし、大丈夫かな？'], ['happy', '{name}、今日もおつかれさま☺️'], ['normal', '静かな夜も、いいよね']],
    sleep: [['normal', '…アーク…おいで…'], ['normal', '…カード…もう1枚…'], ['normal', '…おけ…任せて…すぅ…']],
    more: [['excited', 'いいね、元気だねw'], ['troubled', '押しても、石油は出ないよ笑']],
  },
});
const ASSISTANT_LIFE_POKE_MS = 2800;      // ひとことを出しておく長さ
const ASSISTANT_LIFE_POKE_MORE = { n: 4, ms: 1500 }; // 前の1回から1.5秒以内に続けて押すと数え、4回目から「続けて押した時」の台詞
const assistantLifePokeLast = new Map();  // 助手 → 最後に言った文(開き直しても、続けて同じ文を言わない)
const assistantLifePokePick = (id, kind, rand = Math.random) => {
  const L = ASSISTANT_LIFE_POKE_LINES[id]; const all = L && L[kind]; if (!all || !all.length) return null;
  const rest = all.filter(x => x[1] !== assistantLifePokeLast.get(id)), list = rest.length ? rest : all;
  const [e, t] = list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
  assistantLifePokeLast.set(id, t);
  return { e, t };
};
// 部屋で使う口: [いまの反応 { pid, n, e, text, sleep } か null, 押した時に呼ぶ関数(助手の id, 寝ているか)]
function useAssistantLifePoke(look) {
  const [now, setNow] = React.useState(null);
  const run = React.useRef({ pid: '', at: 0, n: 0, seq: 0, timer: null });
  React.useEffect(() => () => clearTimeout(run.current.timer), []);
  const poke = (pid, sleep) => {
    const r = run.current, t = performance.now();
    r.n = r.pid === pid && t - r.at < ASSISTANT_LIFE_POKE_MORE.ms ? r.n + 1 : 1; r.pid = pid; r.at = t;
    const x = assistantLifePokePick(pid, sleep ? 'sleep' : r.n >= ASSISTANT_LIFE_POKE_MORE.n ? 'more' : look === 'night' ? 'night' : 'day');
    if (!x) return;
    r.seq += 1;
    setNow({ pid, n: r.seq, e: x.e, sleep: !!sleep, text: x.t.replace(/\{name\}/g, assistantLifeProfileCall(pid)) });
    clearTimeout(r.timer); r.timer = setTimeout(() => setNow(null), ASSISTANT_LIFE_POKE_MS);
  };
  return [now, poke];
}
// 1行に入らない時の2行。「、」か空白のうち、真ん中にいちばん近い所で分ける(箱の幅が文に合い、右が余らない)
const assistantLifePokeLines = (text, max) => {
  const w = (t) => [...t].reduce((n, c) => n + (/[ -~]/.test(c) ? 0.6 : 1), 0);
  if (w(text) <= max) return [text];
  const cuts = [...text.matchAll(/、|[！？。] ?| /g)].map(m => m.index + m[0].length).filter(k => k > 1 && k < text.length - 1);
  if (!cuts.length) return [text];
  const k = cuts.reduce((a, b) => (Math.abs(w(text.slice(0, b)) - w(text) / 2) < Math.abs(w(text.slice(0, a)) - w(text) / 2) ? b : a));
  return [text.slice(0, k).trim(), text.slice(k).trim()];
};
// 吹き出し。頭の上に空きがあれば頭の上、無ければ顎の下(顔に重ねない)。寝ている時は、いつも頭の上(ベッドの下に出さない)
function AssistantLifePokeBubble({ now, W, H, x, headTop, chin }) {
  const who = assistantById(now.pid), maxW = Math.min(300, W * 0.72);
  const lines = assistantLifePokeLines(now.text, (maxW - 32) / 13.2), over = now.sleep || headTop >= (lines.length > 1 ? 74 : 56);
  const cx = Math.max(W * 0.36, Math.min(W * 0.64, x));
  return (
    <p key={now.n} className={`rfl-poke${over ? '' : ' low'}`} role="status" data-assistant-life-poke={now.pid} data-assistant-life-poke-sleep={now.sleep ? '1' : '0'}
      style={{ '--ac': (who && who.accent) || '#f472b6', '--tx': `${Math.round(x - cx)}px`, left: cx, maxWidth: maxW, ...(over ? { bottom: Math.min(H - headTop + 8, H - (lines.length > 1 ? 62 : 43)) } : { top: chin + 10 }) }}>{lines.map((t, i) => <span key={i} style={{ display: 'block' }}>{t}</span>)}</p>);
}

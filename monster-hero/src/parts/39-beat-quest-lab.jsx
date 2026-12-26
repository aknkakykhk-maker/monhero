// ── ビートクエスト: イッサ博士の研究所(社長 12/26・台帳 r1226-058・061)。「育てる」「作る」と装備の強化の画面の、絵の欄だけを研究所にする ──
// 材料・うまくいく割合・強くなる数・保存は、ここでは何も決めない。博士に会うのは第6話
const BEAT_QUEST_LAB_EP = 6;
const BEAT_QUEST_LAB_BG = 'images/story-bg/bq_town_shop.jpg';
// 気持ちごとの絵。open 開いた時 / ready 鍛える前 / ok うまくいった / fail うまくいかなかった / lack 材料が足りない
const BEAT_QUEST_LAB_ART = Object.freeze({
  open: 'images/success/issa-hakase.png', ready: 'images/success/issa-hakase.png', ok: 'images/success/issa-hakase.png', fail: 'images/success/issa-hakase.png', lack: 'images/success/issa-hakase.png'
});
const BEAT_QUEST_LAB_SAY = Object.freeze({
  open: ['いらっしゃい！ どれにする？', 'あ、ネジが1本余った。', 'ぼくの発明に、まかせて！'],
  ready: ['いつでもいけるよ！', '機械、あったまってきた！', 'これ、いい音がしそう！'],
  ok: ['できた！ ぼく、天才かも！', '見て見て、ぴっかぴか！', '大成功！ ネジは余ったけど。'],
  fail: ['あれ？ もう1回やろう！', 'ごめん！ ネジが逆だった。', '失敗は、発明のもとだよ！'],
  lack: ['材料が、もう少しいるね。', '集めたら、また来て！', '機械が、おなかをすかせてる。']
});
// 会う前(留守番の機械)の一言
const BEAT_QUEST_LAB_AWAY_SAY = Object.freeze({ open: ['ピピッ。留守番中です'], ready: ['ピッ。準備ができました'], ok: ['ピコーン！ 成功です'], fail: ['ブブー。失敗です'], lack: ['ピー。材料が足りません'] });
const beatQuestLabMode = (story) => (story && Array.isArray(story.cleared) && story.cleared.includes(BEAT_QUEST_LAB_EP) ? 'issa' : globalThis.__mhBeatQuestLabPlan === 'old' ? '' : 'away');
const beatQuestLabTitle = (story, old) => (beatQuestLabMode(story) ? '研究所' : old);
const BQL_CSS = `
.mhqg .lab[data-beat-quest-lab]{--lt:74px;--lk:8px;container:bql/size;display:block;padding:0;background:linear-gradient(#17120c4d,#17120c80),url(${BEAT_QUEST_LAB_BG}) center/cover}
.mhqg:has(.bqc-kd) .lab[data-beat-quest-lab]{--lk:60px}.mhqg .lab[data-beat-quest-lab] .bqc-kd{left:auto;right:6px;top:calc(var(--lt) + 50%);transform:translateY(-75%)}
.lab .bql-who{position:absolute;left:0;bottom:0;top:calc(var(--lt) + 4px);width:40%;overflow:hidden;pointer-events:none}.lab .bql-who img{position:absolute;left:4%;top:0;width:96%;height:auto}
.lab .bql-say{position:absolute;z-index:1;left:41%;right:8px;top:calc(var(--lt) + 8px);margin:0;padding:6px 10px;border:1px solid #e2e8f0;border-radius:12px;background:#17120cf2;color:#fff3d6;font-size:13px;font-weight:700;line-height:1.4;word-break:auto-phrase}
.lab .bql-say span{display:inline-block}
.lab .bql-say::before{content:'';position:absolute;left:-7px;top:14px;border-right:7px solid #e2e8f0;border-block:6px solid transparent}
.lab .bql-out{position:absolute;left:5%;bottom:14%;width:32%;padding:8px 4px;border:3px solid #6a4726;background:#d9b98a;color:#3a2412;text-align:center;font-size:13px;font-weight:900;line-height:1.35;transform:rotate(-3deg);box-shadow:0 3px 0 #3a2412}
.mhqg .lab[data-beat-quest-lab]>img:not(.wart){position:absolute;left:41%;right:var(--lk);bottom:5%;top:calc(var(--lt) + 58px);width:calc(59% - var(--lk));height:auto;max-width:none;max-height:none;height:calc(95% - var(--lt) - 58px);object-fit:contain}
.mhqg .lab[data-beat-quest-lab]>.bql-tx{position:absolute;left:0;right:0;top:0;height:var(--lt);box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-auto-rows:min-content;align-content:center;column-gap:10px;padding:4px 12px;background:#17120ce0;font-weight:700}
.lab>.bql-tx h3{white-space:nowrap;line-height:1.3}.lab>.bql-tx p{line-height:20px;white-space:nowrap}.lab>.bql-tx .st{min-height:0;line-height:20px}.lab>.bql-tx .st:empty{display:none}
.bqf-stage.lab>.bql-tx>:is(h3,.kd,.st){grid-column:1}.bqf-stage.lab>.bql-tx .al{grid-area:1/2;align-self:end;text-align:right}.bqf-stage.lab>.bql-tx .at{grid-area:2/2/4/3;text-align:right;line-height:30px}
.shop.lab>.bql-tx p:nth-of-type(2){grid-area:1/2;align-self:center;text-align:right}.shop.lab>.bql-tx .y{grid-area:2/2;text-align:right}.shop.lab>.bql-tx .users{grid-column:1/-1}
.mhqg .lab[data-beat-quest-lab] .bqf-res{top:calc(var(--lt) + 54px);left:41%;right:auto;bottom:auto}.shop.lab>.bqf{position:absolute;inset:0;pointer-events:none}
.mhqg .mhqg-stage.lab[data-beat-quest-lab]{--lt:30px;position:relative}.mhqg .mhqg-stage.wpn.lab[data-beat-quest-lab]{--lt:54px}.mhqg .mhqg-stage.lab::before{display:none}
.mhqg .mhqg-stage.lab>:is(svg,img.wart){left:41%;right:var(--lk);width:calc(59% - var(--lk));max-width:none;top:calc(var(--lt) + 58px);height:calc(95% - var(--lt) - 58px);object-fit:contain;margin:0}.mhqg .mhqg-stage.lab>.res{top:auto;bottom:10px}
@media(orientation:landscape) and (max-width:600px){.mhqg:is([data-beat-quest-gear=forge],[data-beat-quest-gear=wforge])>.mhqg-hd .mh-screen-head :is(h1,h2){font-size:13px;letter-spacing:-.5px}}
@media(max-width:340px),(max-height:340px){.mhqg .lab[data-beat-quest-lab]{--lt:58px}.mhqg .lab[data-beat-quest-lab]>.bql-tx{padding:2px 8px}.lab .bql-say{font-size:11px;padding:4px 8px;right:4px;top:calc(var(--lt) + 4px)}.lab>.bql-tx p,.lab>.bql-tx .st{line-height:16px}.bqf-stage.lab>.bql-tx .at{line-height:24px}
 .mhqg .lab[data-beat-quest-lab]>img:not(.wart){top:calc(var(--lt) + 38px);height:calc(97% - var(--lt) - 38px)}.lab .bql-out{font-size:11px;padding:4px 2px;border-width:2px;bottom:10%}}
/* 絵の欄が低い時(縦320)は、一言を博士の胸の前へ下げて、装備を欄いっぱいに見せる */
@container bql (max-height:190px){.mhqg .lab[data-beat-quest-lab]>*{--lt:44px}.mhqg .lab[data-beat-quest-lab]>.bql-tx{padding:0 8px}.mhqg .lab[data-beat-quest-lab]>.bql-tx h3{font-size:16px;line-height:20px}.mhqg .bqf-stage.lab>.bql-tx h3{grid-area:1/1}.mhqg .bqf-stage.lab>.bql-tx .kd{grid-area:2/1}.mhqg .lab[data-beat-quest-lab]>.bql-tx .st{grid-area:1/1;justify-self:end;min-height:0;font-size:13px;line-height:20px}.mhqg .bqf-stage.lab>.bql-tx .al{align-self:center;padding-right:0}.mhqg .bqf-stage.lab[data-beat-quest-lab]>.bql-tx .at{grid-area:2/2;font-size:16px;line-height:18px}.lab .bql-who{width:34%}.lab .bql-say{left:6px;right:auto;max-width:58%;top:auto;bottom:4px;padding:3px 8px}.lab .bql-say::before{left:22px;top:-7px;border:0;border-inline:6px solid transparent;border-bottom:7px solid #e2e8f0}
 .mhqg .lab[data-beat-quest-lab]>img:not(.wart){left:60%;width:calc(40% - var(--lk));top:calc(var(--lt) + 3px);height:calc(100% - var(--lt) - 6px)}.lab .bql-out{bottom:36px}.mhqg .lab[data-beat-quest-lab] .bqf-res{top:calc(var(--lt) + 4px);left:38%}}`;
// 博士(会う前は留守の札)と一言。target … 見ている物 / result … うまくいった・いかなかった / can … 今できるか / lack … 材料が足りないか
const BeatQuestLabCrew = ({ mode, target = '', result = '', n = 0, can = false, lack = false }) => {
  const [first] = React.useState(target), [at] = React.useState(() => Math.floor(Math.random() * 3));
  const mood = result ? (result === 'fail' ? 'fail' : 'ok') : lack ? 'lack' : can && target !== first ? 'ready' : 'open';
  const list = (mode === 'issa' ? BEAT_QUEST_LAB_SAY : BEAT_QUEST_LAB_AWAY_SAY)[mood], turn = mood === 'open' ? at : result ? n : [...target].reduce((s, c) => s + c.charCodeAt(0), 0);
  return (<><style>{BQL_CSS}</style>
    {mode === 'issa' ? <div className="bql-who"><img src={BEAT_QUEST_LAB_ART[mood]} alt="イッサ博士" draggable={false} /></div> : <p className="bql-out">ただいま<br />外出中</p>}
    <p className="bql-say" role="status" data-beat-quest-lab-say={mood}>{list[turn % list.length].split(' ').map((t, i) => <React.Fragment key={i}>{i ? ' ' : ''}<span>{t}</span></React.Fragment>)}</p></>);
};

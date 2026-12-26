// ── ビートクエスト: イッサ博士の研究所(社長 12/26・台帳 r1226-058・061)。「育てる」「作る」と装備の強化の画面の、絵の欄だけを研究所にする ──
// 材料・うまくいく割合・強くなる数・保存は、ここでは何も決めない。博士に会うのは第6話
const BEAT_QUEST_LAB_EP = 6;
const BEAT_QUEST_LAB_BG = 'images/ui/beat-quest-lab/lab-wide.webp';
// 気持ちごとの絵。open 開いた時 / ready 鍛える前 / ok うまくいった / fail うまくいかなかった / lack 材料が足りない
const BEAT_QUEST_LAB_ART = Object.freeze({
  open: 'images/ui/beat-quest-lab/issa-smile.webp', ready: 'images/ui/beat-quest-lab/issa-smile.webp', ok: 'images/ui/beat-quest-lab/issa-smile.webp', fail: 'images/ui/beat-quest-lab/issa-smile.webp', lack: 'images/ui/beat-quest-lab/issa-smile.webp'
});
const BEAT_QUEST_LAB_SAY = Object.freeze({
  open: ['いらっしゃい！ どれにする？', 'ネジが1本、余っちゃった。', 'ぼくの発明に、まかせて！'],
  ready: ['いつでもいけるよ！', '機械、あったまってきた！', 'これ、いい音がしそう！'],
  ok: ['できた！ ぼく、天才かも！', '見て見て、ぴっかぴか！', '大成功！ ネジは余ったけど。'],
  fail: ['あれ？ もう1回やろう！', 'ごめん！ ネジが逆だった。', '失敗は、発明のもとだよ！'],
  lack: ['材料が、もう少しいるね。', '集めたら、また来て！', '機械が、おなかをすかせてる。']
});
// 研究所になるのは、第6話を終えた後(社長 12/26・r1226-066)。それまでは今までの画面のまま。返すのは 'issa' か ''
const beatQuestLabMode = (story) => (story && Array.isArray(story.cleared) && story.cleared.includes(BEAT_QUEST_LAB_EP) ? 'issa' : '');
const beatQuestLabTitle = (story, old) => (beatQuestLabMode(story) ? '研究所' : old);
// 置き方: 上の帯(--lt)に名前と数字 / 左に博士(幅 --wt・絵は 2:3)/ 博士の幅の右だけに、一言・印・装備。だから一言は顔にも手にもかからない
//   --by … 一言の高さ。欄が縦に長い時は、博士の頭の高さまで下げる / --lk … 右の空き(育てる物の切り替えが出る時は広げる)
const BQL_CSS = `
.mhqg .lab[data-beat-quest-lab]{--lt:74px;--wt:46cqw;--say:46px;--by:max(calc(var(--lt) + 8px),calc(100cqh - var(--wt)*1.5 + 4px));--lk:8px;container:bql/size;display:block;padding:0!important;background:linear-gradient(#17120c1f,#17120c66),url(${BEAT_QUEST_LAB_BG}) 26% 60%/cover}
.mhqg .lab[data-beat-quest-lab=item]{--lt:0px}.mhqg.bqc .lab[data-beat-quest-lab]{--lt:84px}.mhqg.bqc.made .lab[data-beat-quest-lab]{--lt:0px}
.mhqg:has(.bqc-kd) .lab[data-beat-quest-lab]{--lk:60px;--say:54px}.mhqg .lab[data-beat-quest-lab] .bqc-kd{left:auto;right:6px}
.lab .bql-who{position:absolute;left:0;bottom:0;top:calc(var(--lt) + 2px);width:var(--wt);overflow:hidden;pointer-events:none;display:flex;flex-direction:column}.lab .bql-who img{display:block;width:100%;height:auto;flex:none;margin-top:auto}
.lab .bql-say{position:absolute;z-index:1;left:calc(var(--wt) + 2px);max-width:calc(100cqw - var(--wt) - var(--lk) - 2px);box-sizing:border-box;top:var(--by);margin:0;padding:5px 9px;border:1px solid #e2e8f0;border-radius:12px;background:#17120cf2;color:#fff3d6;font-size:13px;font-weight:700;line-height:1.4;word-break:auto-phrase}
.lab .bql-say span{display:inline-block}
.lab .bql-say::before{content:'';position:absolute;left:-7px;top:10px;border-right:7px solid #e2e8f0;border-block:6px solid transparent}
.mhqg .lab[data-beat-quest-lab]>:is(img:not(.wart),img.wart,svg){position:absolute;left:var(--wt);right:var(--lk);margin:0;top:calc(var(--by) + var(--say));bottom:4%;width:calc(100cqw - var(--wt) - var(--lk));height:calc(96cqh - var(--by) - var(--say));max-width:none;max-height:none;object-fit:contain;filter:drop-shadow(0 3px 3px #0009)}
.mhqg .lab[data-beat-quest-lab]>.bql-tx{position:absolute;left:0;right:0;top:0;height:var(--lt);box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-auto-rows:min-content;align-content:center;column-gap:10px;padding:4px 12px;background:#17120ce0;font-weight:700}
.mhqg:has(.bqc-kd) .lab[data-beat-quest-lab]>.bql-tx{padding-right:62px}
.lab>.bql-tx h3{white-space:nowrap;line-height:1.3}.lab>.bql-tx p{line-height:20px;white-space:nowrap}.mhqg .lab[data-beat-quest-lab]>.bql-tx .st{min-height:0;line-height:20px}.lab>.bql-tx .st:empty{display:none}
.bqf-stage.lab>.bql-tx>:is(h3,.kd,.st){grid-column:1}.bqf-stage.lab>.bql-tx .al{grid-area:1/2;align-self:end;text-align:right}.bqf-stage.lab>.bql-tx .at{grid-area:2/2/4/3;text-align:right;line-height:30px}
.mhqg.crf:not(.bqc) .shop.lab>.bql-tx p:nth-of-type(2){grid-area:1/2;align-self:center;text-align:right}.mhqg.crf:not(.bqc) .shop.lab>.bql-tx .y{grid-area:2/2;text-align:right}.shop.lab>.bql-tx .users{grid-column:1/-1}
.bqc .shop.lab>.bql-tx>*{grid-column:1/-1}.bqc .shop.lab>.bql-tx h3{overflow:hidden;text-overflow:ellipsis}
.mhqg .lab[data-beat-quest-lab] .bqf-res{top:calc(var(--by) + var(--say) - 6px);left:var(--wt);right:auto;bottom:auto}.shop.lab>.bqf{position:absolute;inset:0;pointer-events:none;z-index:1}
.mhqg .mhqg-stage.lab[data-beat-quest-lab]{--lt:30px;position:relative}.mhqg .mhqg-stage.wpn.lab[data-beat-quest-lab]{--lt:54px}.mhqg .mhqg-stage.wpn.lab .lean{font-size:10px;letter-spacing:-.3px;white-space:nowrap}.mhqg .mhqg-stage.lab::before{display:none}.mhqg .mhqg-stage.lab>.res{left:var(--wt);right:auto;bottom:auto;top:calc(var(--by) + var(--say) - 6px)}.mhqg .mhqg-stage.lab>.go{left:auto;right:8px}
/* 移す刻印を選ぶ所は、2つの品を並べて見せるので、背景だけ */
.mhqg.bqc.pick .shop{background:linear-gradient(#17120c8c,#17120cb8),url(${BEAT_QUEST_LAB_BG}) 26% 60%/cover}
@media(orientation:landscape) and (max-width:600px){.mhqg:is([data-beat-quest-gear=forge],[data-beat-quest-gear=wforge])>.mhqg-hd .mh-screen-head :is(h1,h2){font-size:13px;letter-spacing:-.5px}}
@container bql (max-width:275px){.mhqg:has(.bqc-kd) .lab[data-beat-quest-lab]>*{--wt:38cqw;--say:58px}.lab .bql-say{font-size:11px;padding:3px 7px}.bqc .shop.lab>.bql-tx p,.bqc .shop.lab>.bql-tx .n{font-size:11px;line-height:16px}.bqc .shop.lab>.bql-tx h3{font-size:14px;line-height:18px}.bqc .shop.lab>.bql-tx .ws{gap:0 .4em}.mhqg .bqc .lab[data-beat-quest-lab]>.bql-tx,.mhqg.bqc .lab[data-beat-quest-lab]>.bql-tx{padding-left:8px}}
/* 絵の欄が低い時(縦320など): 帯を2行にし、博士は胸から上。一言は1行で、その下を装備に全部使う */
@container bql (max-height:215px){.mhqg .lab[data-beat-quest-lab]>*{--lt:44px;--wt:37cqw;--say:27px;--by:calc(var(--lt) + 4px)}.mhqg .mhqg-stage.lab[data-beat-quest-lab]>*{--lt:26px;--say:42px}.mhqg.bqc.made .lab[data-beat-quest-lab]>*{--lt:0px}.mhqg:has(.bqc-kd) .lab[data-beat-quest-lab]>*{--say:41px}
 .lab .bql-say{font-size:11px;padding:3px 7px}.lab .bql-say::before{top:6px}
 .mhqg .lab[data-beat-quest-lab]>.bql-tx{padding-block:0;padding-left:8px}.mhqg .lab[data-beat-quest-lab]>.bql-tx h3{font-size:16px;line-height:20px}.lab>.bql-tx p{line-height:18px}.mhqg .bqf-stage.lab>.bql-tx h3{grid-area:1/1}.mhqg .bqf-stage.lab>.bql-tx .kd{grid-area:2/1}.mhqg .lab[data-beat-quest-lab]>.bql-tx .st{grid-area:1/1;justify-self:end;font-size:13px;line-height:20px}.mhqg .bqf-stage.lab>.bql-tx .al{align-self:center}.mhqg .bqf-stage.lab[data-beat-quest-lab]>.bql-tx .at{grid-area:2/2;font-size:16px;line-height:18px}
 .bqc .shop.lab>.bql-tx>.y{grid-area:1/2}.bqc .shop.lab>.bql-tx h3{grid-column:1}.bqc .shop.lab>.bql-tx .n~.n{display:none}}
/* 武器の鍛冶場の低い欄: 帯は名前と型の2行。幅が狭い横は、型が2行になる分だけ帯を広げる */
@container bql (max-height:215px){.mhqg .mhqg-stage.wpn.lab[data-beat-quest-lab]>*{--lt:38px}.mhqg .mhqg-stage.wpn.lab .sub{display:none}.mhqg .mhqg-stage.wpn.lab .lean{top:20px}}
@container bql (max-height:215px) and (max-width:275px){.mhqg .mhqg-stage.wpn.lab[data-beat-quest-lab]>*{--lt:52px}.mhqg .mhqg-stage.wpn.lab .lean{white-space:normal;line-height:15px;word-break:auto-phrase}}
@media(max-width:340px) and (orientation:portrait){.mhqg .mhqg-stage.wpn.lab{min-height:134px}}
/* もっと低い時(縦320の防具): 右の端を品に全部使い、一言は博士と品の間に2行で */
@container bql (max-height:135px){.lab .bql-say{max-width:36cqw;font-size:10px;line-height:1.3}.mhqg .mhqg-stage.lab[data-beat-quest-lab]>:is(svg,img.wart){left:72cqw;right:auto;width:27cqw;top:calc(var(--lt) + 3px);height:calc(97cqh - var(--lt) - 3px)}.mhqg .mhqg-stage.lab>.res{top:auto;bottom:4px;font-size:14px;padding:1px 8px}.mhqg .mhqg-stage.lab>.go{right:auto;left:38cqw;bottom:4px}}
/* 縦320: 下の2段を少し詰めて、絵の欄を広げる */
@media(max-width:340px){.mhqg.bqf:has(>.lab) .bqf-row{min-height:78px;padding-block:4px}}
/* 総合力の帯: 装備と「成功」を隠さないよう、2行に詰める。低い縦の画面は札の列の上・横は絵の欄の下 */
@media(orientation:landscape),(max-height:699px){.mhqg[data-beat-quest-gear="arms"]:has(>.lab)~.bqforce{display:grid;grid-template-columns:minmax(0,auto) auto;justify-content:center;align-items:baseline;column-gap:8px;padding:2px 8px 3px}.mhqg[data-beat-quest-gear="arms"]:has(>.lab)~.bqforce:not(.wide){top:auto;bottom:318px}.mhqg[data-beat-quest-gear="arms"]:has(>.lab)~.bqforce.wide{left:21%;width:min(300px,41%)}.mhqg[data-beat-quest-gear="arms"]:has(>.lab)~.bqforce .one{font-size:13px;gap:4px}.mhqg[data-beat-quest-gear="arms"]:has(>.lab)~.bqforce .one b{font-size:20px}.mhqg[data-beat-quest-gear="arms"]:has(>.lab)~.bqforce .team{grid-column:1/-1;margin:0;padding:0;border:0;font-size:11px}}`;
// 博士と一言。「、」と空きの所だけで折る。target … 見ている物 / result … うまくいった・いかなかった / can … 今できるか / lack … 材料が足りないか
const BeatQuestLabCrew = ({ target = '', result = '', n = 0, can = false, lack = false }) => {
  const [first] = React.useState(target), [at] = React.useState(() => Math.floor(Math.random() * 3));
  const mood = result ? (result === 'fail' ? 'fail' : 'ok') : lack ? 'lack' : can && target !== first ? 'ready' : 'open';
  const list = BEAT_QUEST_LAB_SAY[mood], turn = mood === 'open' ? at : result ? n : [...target].reduce((s, c) => s + c.charCodeAt(0), 0);
  return (<><style>{BQL_CSS}</style>
    <div className="bql-who"><img src={BEAT_QUEST_LAB_ART[mood]} alt="イッサ博士" draggable={false} /></div>
    <p className="bql-say" role="status" data-beat-quest-lab-say={mood}>{list[turn % list.length].replace(/、/g, '、|').replace(/ /g, ' |').split('|').map((t, i) => <React.Fragment key={i}><span>{t.trim()}</span>{t.endsWith(' ') ? ' ' : ''}</React.Fragment>)}</p></>);
};

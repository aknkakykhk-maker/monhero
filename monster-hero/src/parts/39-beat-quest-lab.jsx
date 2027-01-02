// ── ビートクエスト: イッサ博士の研究所(社長 12/26・台帳 r1226-058・061)。「育てる」「作る」と装備の強化の画面の、絵の欄だけを研究所にする ──
// 材料・うまくいく割合・強くなる数・保存は、ここでは何も決めない。博士に会うのは第6話
const BEAT_QUEST_LAB_EP = 6;
const BEAT_QUEST_LAB_BG = 'images/ui/beat-quest-lab/lab-wide.webp', BEAT_QUEST_LAB_BG_TALL = 'images/ui/beat-quest-lab/lab-tall.webp';
// 気持ちごとの絵。open 開いた時 / ready 鍛える前 / work 鍛えている間 / ok 強化がうまくいった / other 重ねた・移した / rare 珍しい物ができた / fail うまくいかなかった / lack 材料が足りない
//   表情の6枚は、頭の大きさと場所が同じ。全身の2枚(work・success)は引いた絵なので、CSS で頭の大きさと場所をそろえる
const BEAT_QUEST_LAB_ART = Object.freeze({
  open: 'images/ui/beat-quest-lab/issa-smile.webp', ready: 'images/ui/beat-quest-lab/issa-idea.webp', work: 'images/ui/beat-quest-lab/issa-work.webp', ok: 'images/ui/beat-quest-lab/issa-success.webp',
  other: 'images/ui/beat-quest-lab/issa-proud.webp', rare: 'images/ui/beat-quest-lab/issa-surprise.webp', fail: 'images/ui/beat-quest-lab/issa-sad.webp', lack: 'images/ui/beat-quest-lab/issa-think.webp'
});
const BEAT_QUEST_LAB_WORK_MS = 420, BEAT_QUEST_LAB_WORK_FAST = 180; // 結果の前に「鍛えている」絵を見せる長さ(後ろは、押しっぱなしで続ける時)。計算と保存は待たせない(見せ方だけ)
const BEAT_QUEST_LAB_SAY = Object.freeze({ // | … せまい欄で折ってよい所(字は出ない)
  open: ['いらっしゃい！ どれにする？', 'ネジが1本、余っちゃった。', 'ぼくの発明に、まかせて！'],
  ready: ['いつでもいけるよ！', '機械、あったまってきた！', 'これ、いい音がしそう！'],
  ok: ['できた！ ぼく、天才かも！', '見て見て、ぴっかぴか！', '大成功！ ネジは余ったけど。'],
  rare: ['うわ、すごいのができた！', 'こんなの、初めて見た！', 'ネジ、足りてたみたい！'],
  fail: ['あれ？ もう1回やろう！', 'ごめん！ ネジが逆だった。', '失敗は、発明のもとだよ！'],
  lack: ['材料が、もう少しいるね。', '集めたら、また来て！', '機械が、おなかを|すかせてる。']
});
// 研究所になるのは、第6話を終えた後(社長 12/26・r1226-066)。それまでは今までの画面のまま。返すのは 'issa' か ''
const beatQuestLabMode = (story) => (story && Array.isArray(story.cleared) && story.cleared.includes(BEAT_QUEST_LAB_EP) ? 'issa' : '');
// 名前(社長 12/26・r1226-069「同じとこだからまとめて」): 第6話の後は、装備工房の全部が研究所。入口と最初の画面が「研究所」で、中の画面の題は、する事の名前にする
const beatQuestLabTitle = (story, after, before) => (beatQuestLabMode(story) ? after : before);
const beatQuestLabHome = (story) => beatQuestLabTitle(story, '研究所', '装備工房');
const beatQuestLabBack = (story) => beatQuestLabTitle(story, '研究所へ', '装備へ');
// 部屋の背景だけを敷く画面(持ち物・図鑑・合成・経験値を分ける・合体技・覚醒・アビリティ)。博士は出さない。字と札が読めるよう、並ぶ所は暗い幕を重ね、札の地は濃くする
//   モンスターが主役の画面(分ける・アビリティ・覚醒)は、絵の欄を明るいまま見せ、足もとに影を置く
const BQL_ROOM_CSS = `
.mhqg{--lab:url(${BEAT_QUEST_LAB_BG_TALL});background:linear-gradient(#17120cc2,#17120cd6),#241c16 var(--lab) 50% 30%/cover}
@media(orientation:landscape){.mhqg{--lab:url(${BEAT_QUEST_LAB_BG});background-position:0 0,50% 42%}
 /* 上の緑の帯は、右の端まで1本にする */
 .mhqg[data-beat-quest-gear=fuse]>.mhqg-hd{grid-column:1/-1}.mhqg>:is(.mhqg-tabs,.mhqg-who){align-self:stretch;align-items:center;border:0;background:#26342a var(--gw-header) center/cover}}
.mhqg :is(.mhqg-tile,.mhqg-tile.wpn){background:#1c1611d9}.mhqg .mhqg-tile.empty,.mhqg .mhqg-tile.unk{background:#241e18cc}
.mhqg .mhqg-cx p,.mhqg .mhqg-none,.mhqg .mhqg-line small{color:#fff3d6;text-shadow:0 1px 2px #0d0905,0 0 3px #0d0905}
.mhqg.bqq .sc{background-image:linear-gradient(#17120c26,#17120c4d),url(${BEAT_QUEST_LAB_BG});background-size:auto,auto 165%;background-position:0 0,34% 82%}
.mhqg.bqq .sc .m{filter:drop-shadow(0 3px 3px #0009)}
.mhqg .bqc{background:none}.mhqg .bqc .none{color:#fff3d6;text-shadow:0 1px 2px #0d0905}
@media(orientation:landscape) and (max-width:600px){.mhqg[data-beat-quest-gear=inv]>.mhqg-hd .mh-screen-head :is(h1,h2){font-size:13px;letter-spacing:-.5px}}`;
// 鍛えている間は、押す前の記録(st)のまま見せて、成功・失敗の印と一緒に、名前・数字・かけらの残りを変える(社長 12/26)。保存は押した時に済んでいて、変えるのは見せ方だけ
//   run(保存する関数) … 保存を始めると同時に「鍛えている」にする。保存できなかった時は、すぐ戻す / skip … 待たずに結果を見せる / on … 研究所の時だけ
// 作る・鍛える所の音(社長 r1226-729「この音で組み込む」)。防具とアクセを作る所の印(BEAT_QUEST_GC_ON)と一緒に鳴り始める。大きさは効果音の設定に従う
//   se … { k: 'plus' 強化(plus が今の数) | 'dup' 重ねる | 'craft' 作る(rarity) | 'insc' 刻印 }。始まり: つち(+5・+10 で重くなる)か火に入れる音 / 終わり: できた・特別(エピックから・+10 から)・刻印を彫る・失敗は冷ます音
const beatQuestForgeSound = (name, db = 0) => { if (typeof Audio_ === 'undefined' || !Audio_ || typeof Audio_.fgPlaySeFile !== 'function') return; const t = Date.now(); void Promise.resolve(Audio_.fgPlaySeFile(`audio/se-x-forge-${name}.mp3`, { db, wanted: () => Date.now() - t < 500 })).catch(() => {}); };
const beatQuestForgeSe = (se, out) => { // out … undefined なら始まり。できなかった時(null・false)は鳴らさない
  if (!se || !beatQuestGcOn()) return; const n = se.plus || 0;
  if (out === undefined) { beatQuestForgeSound(se.k === 'craft' ? 'heat' : se.k === 'plus' ? (n < 5 ? 'light' : n < 10 ? 'medium' : 'heavy') : 'medium'); return; }
  if (!out) return; const now = BEAT_QUEST_STORE.get().forge, fail = se.k === 'plus' && (out.result || (now && now.result)) === 'fail';
  beatQuestForgeSound(fail ? 'quench' : se.k === 'insc' ? 'engrave' : se.k === 'craft' ? (se.rarity === 'R' || se.rarity === 'L' ? 'special' : 'done') : se.k === 'plus' && n >= 9 ? 'special' : 'done');
};
const useBeatQuestLabWork = (st, on) => {
  const [keep, setKeep] = React.useState(null), box = React.useRef({ t: 0, n: 0 }), now = React.useRef(st); now.current = st;
  React.useEffect(() => () => clearTimeout(box.current.t), []);
  const skip = () => { clearTimeout(box.current.t); box.current.n += 1; setKeep(null); };
  const run = async (save, ms = BEAT_QUEST_LAB_WORK_MS, se = null) => {
    beatQuestForgeSe(se);
    if (!on || matchMedia('(prefers-reduced-motion:reduce)').matches) { const out = await save(); beatQuestForgeSe(se, out || null); return out; }
    const b = box.current, n = (b.n += 1), at = Date.now(); clearTimeout(b.t); setKeep(now.current);
    let out = null; try { out = await save(); } finally { if (b.n === n) { if (out) b.t = setTimeout(() => { skip(); beatQuestForgeSe(se, out); }, Math.max(0, ms - (Date.now() - at))); else skip(); } }
    return out;
  };
  return { st: keep || st, work: !!keep, skip, run };
};
// 置き方: 上の帯(--lt)に名前と数字 / 左に博士(幅 --wt・絵は 2:3)/ 博士の幅の右だけに、一言・印・装備。だから一言は顔にも手にもかからない
//   --tb … 作業台の天板の高さ(装備の下のはし)/ --by … 一言の高さ / --lk … 右の空き
const BQL_CSS = `
.mhqg .lab[data-beat-quest-lab]{--lt:74px;--wt:46cqw;--say:46px;--st:50px;--tb:78cqh;--by:max(calc(var(--lt) + 8px),min(calc(100cqh - var(--wt)*1.5 - 30px),calc(var(--tb) - 240px)));--lk:8px;container:bql/size;display:block;padding:0!important;isolation:isolate;background:#3a2a24}
/* 一言は、育てる・作るの画面の「欄の中の p」の決まり(字13)に負けないよう、頭に .mhqg を付ける */
/* 背景: 作業台の天板の真ん中を、装備を置く所(--tb の高さ・右の欄の真ん中)に合わせる。--bs … 絵の高さ。欄を必ず埋める大きさにする */
.lab .bql-bg{position:absolute;z-index:-1;inset:0;--bs:max(calc(var(--tb)*1.53),76cqw);--bx:calc((var(--wt) + 100cqw - var(--lk))/2);background:linear-gradient(#17120c14,#17120c33),url(${BEAT_QUEST_LAB_BG}) no-repeat;background-size:auto,auto var(--bs);background-position:0 0,calc(var(--bx) - var(--bs)*.9525) calc(var(--tb) - var(--bs)*.655)}
.lab .bql-bg::after{content:'';position:absolute;left:var(--bx);top:var(--tb);width:30cqw;height:26px;transform:translate(-50%,-62%);background:radial-gradient(50% 50%,#1a0d06cc,#1a0d0666 55%,transparent)}
@container bql (max-aspect-ratio:5/6){.lab .bql-bg{--bs:max(calc(var(--tb)*1.76),150cqw);background-image:linear-gradient(#17120c14,#17120c33),url(${BEAT_QUEST_LAB_BG_TALL});background-position:0 0,calc(var(--bx) - var(--bs)*.41) calc(var(--tb) - var(--bs)*.575)}}
.mhqg .lab[data-beat-quest-lab=item]{--lt:0px}.mhqg.bqc .lab[data-beat-quest-lab]{--lt:84px}.mhqg.bqc.made .lab[data-beat-quest-lab]{--lt:0px}
.lab .bql-who{position:absolute;left:0;bottom:0;top:calc(var(--lt) + 2px);width:var(--wt);overflow:hidden;pointer-events:none;display:flex;flex-direction:column}.lab .bql-fig{position:relative;flex:none;width:100%;aspect-ratio:2/3;margin-top:auto;overflow:hidden}.lab .bql-fig img{position:absolute;left:0;top:0;width:100%;max-width:none;height:auto}
/* 全身の2枚: 表情の絵と頭の大きさ・場所をそろえる倍率 */
.lab .bql-fig img.ok{width:130%;left:-14.3%;top:-6.2%}.lab .bql-fig img.work{width:133%;left:-25.1%;top:-7.3%}
.mhqg .lab .bql-say{position:absolute;z-index:1;left:calc(var(--wt) + 2px);max-width:calc(100cqw - var(--wt) - var(--lk) - 2px);box-sizing:border-box;top:var(--by);margin:0;padding:5px 9px;border:1px solid #e2e8f0;border-radius:12px;background:#17120cf2;color:#fff3d6;font-size:13px;font-weight:700;line-height:1.4;word-break:auto-phrase}
.mhqg .lab .bql-say span{display:inline-block}
.mhqg .lab .bql-say::before{content:'';position:absolute;left:6px;bottom:-8px;border-top:8px solid #e2e8f0;border-right:10px solid transparent;transform:skewX(24deg)}
.mhqg .lab[data-beat-quest-lab]>:is(img:not(.wart),img.wart,svg){position:absolute;left:var(--wt);right:var(--lk);margin:0;top:calc(var(--by) + var(--say));width:calc(100cqw - var(--wt) - var(--lk));height:calc(var(--tb) + 3.5cqh - var(--by) - var(--say));max-width:none;max-height:none;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 2px 2px #0008)}
.mhqg .lab[data-beat-quest-lab]>.bql-tx{position:absolute;left:0;right:0;top:0;height:var(--lt);box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-auto-rows:min-content;align-content:center;column-gap:10px;padding:4px 12px;background:#17120ce0;font-weight:700}
.lab>.bql-tx h3{white-space:nowrap;line-height:1.3}.lab>.bql-tx p{line-height:20px;white-space:nowrap}.mhqg .lab[data-beat-quest-lab]>.bql-tx .st{min-height:0;line-height:20px}.lab>.bql-tx .st:empty{display:none}
.bqf-stage.lab>.bql-tx>:is(h3,.kd,.st){grid-column:1}.bqf-stage.lab>.bql-tx .al{grid-area:1/2;align-self:end;text-align:right}.bqf-stage.lab>.bql-tx .at{grid-area:2/2/4/3;text-align:right;line-height:30px}
.mhqg.crf:not(.bqc) .shop.lab>.bql-tx p:nth-of-type(2){grid-area:1/2;align-self:center;text-align:right}.mhqg.crf:not(.bqc) .shop.lab>.bql-tx .y{grid-area:2/2;text-align:right}.shop.lab>.bql-tx .users{grid-column:1/-1}
/* 武器の技の行(だれの・何の技か・39-beat-quest-arm-ui.jsx): 品の種類の下に1行足すので、帯を少し高くする。低い欄(2行)では、種類の代わりに出す */
.mhqg.bqf .bqf-stage.lab[data-beat-quest-lab]{--lt:90px}.mhqg .bqf-stage.lab>.bql-tx .at{grid-area:2/2/5/3}.mhqg.crf:not(.bqc) .shop.lab:not(.uq)>.bql-tx>.ln{grid-area:3/1/4/3;justify-self:start;text-align:left;font-size:12px}.mhqg.crf:not(.bqc) .shop.lab:not(.uq)>.bql-tx>.users{grid-area:1/2/3/3;justify-self:end;align-self:center}
@container bql (max-height:215px){.mhqg.bqf .bqf-stage.lab[data-beat-quest-lab]>*{--lt:44px}.mhqg .lab:not(.uq)>.bql-tx:has(>.bqa-tl,>.ln)>.kd{display:none}.mhqg .lab:not(.uq)>.bql-tx>.bqa-tl{grid-area:2/1}.mhqg.crf:not(.bqc) .shop.lab:not(.uq)>.bql-tx>.ln{grid-area:2/1/3/3;font-size:11px}.mhqg.crf:not(.bqc) .shop.lab:not(.uq)>.bql-tx>.users{grid-area:1/2}}
@container bql (max-width:275px){.mhqg .lab>.bql-tx>.bqa-tl{font-size:11px!important}.mhqg .lab>.bql-tx>.ln .any{display:none}}
/* ボス専用武器を作る所: 効果の字が長いので、帯の下の段を全部使う。持てるモンスターは右上 */
.mhqg.crf .shop.uq.lab[data-beat-quest-lab]{--lt:88px}.mhqg.crf:not(.bqc) .shop.uq.lab>.bql-tx .y{grid-area:3/1/4/3;justify-self:start;text-align:left;font-size:12px;line-height:16px;white-space:normal}.mhqg.crf:not(.bqc) .shop.uq.lab>.bql-tx .users{grid-area:1/2/3/3;justify-self:end;align-self:center}.mhqg.crf .shop.uq.lab>.bql-tx .users :is(img,canvas,span,div){max-height:34px}.mhqg.crf .shop.uq.lab>.bql-tx h3{font-size:16px;white-space:nowrap}
.bqc .shop.lab>.bql-tx>*{grid-column:1/-1}.bqc .shop.lab>.bql-tx h3{overflow:hidden;text-overflow:ellipsis}
.mhqg .lab[data-beat-quest-lab] .bqf-res{top:calc(var(--by) + var(--st));left:var(--wt);right:auto;bottom:auto}.shop.lab>.bqf{position:absolute;inset:0;pointer-events:none;z-index:1}
.mhqg .mhqg-stage.lab[data-beat-quest-lab]{--lt:30px;position:relative}.mhqg .mhqg-stage.wpn.lab[data-beat-quest-lab]{--lt:54px}.mhqg .mhqg-stage.wpn.lab .lean{font-size:10px;letter-spacing:-.3px;white-space:nowrap}.mhqg .mhqg-stage.lab::before{display:none}.mhqg .mhqg-stage.lab>.res{left:var(--wt);right:auto;bottom:auto;top:calc(var(--by) + var(--st))}.mhqg .mhqg-stage.lab>.go{left:auto;right:8px}
/* 移す刻印を選ぶ所は、2つの品を並べて見せるので、背景だけ */
.mhqg.bqc.pick .shop{background:linear-gradient(#17120c8c,#17120cb8),url(${BEAT_QUEST_LAB_BG}) 26% 60%/cover}
@media(orientation:landscape) and (max-width:600px){.mhqg:is([data-beat-quest-gear=forge],[data-beat-quest-gear=wforge])>.mhqg-hd .mh-screen-head :is(h1,h2){font-size:13px;letter-spacing:-.5px}}
@container bql (max-width:275px){.mhqg .lab .bql-say{font-size:11px;padding:3px 7px}.bqc .shop.lab>.bql-tx p,.bqc .shop.lab>.bql-tx .n{font-size:11px;line-height:16px}.bqc .shop.lab>.bql-tx h3{font-size:14px;line-height:18px}.bqc .shop.lab>.bql-tx .ws{gap:0 .4em}.mhqg .bqc .lab[data-beat-quest-lab]>.bql-tx,.mhqg.bqc .lab[data-beat-quest-lab]>.bql-tx{padding-left:8px}}
/* 防具とアクセ・刻印の画面: 帯が高いので、台を下げて装備を大きく */
@container bql (max-height:290px){.mhqg.bqc .lab[data-beat-quest-lab]>*{--tb:88cqh}}
/* 絵の欄が低い時(縦320など): 帯を2行にし、博士は胸から上。一言は1行で、その下を装備に全部使う */
@container bql (max-height:215px){.mhqg .lab[data-beat-quest-lab]>*{--lt:44px;--wt:37cqw;--say:29px;--st:41px;--tb:93cqh;--by:calc(var(--lt) + 4px)}.mhqg .mhqg-stage.lab[data-beat-quest-lab]>*{--lt:26px;--say:42px}.mhqg.bqc.made .lab[data-beat-quest-lab]>*{--lt:0px}
 .mhqg .lab .bql-say{font-size:11px;padding:3px 7px}.mhqg .lab .bql-say::before{left:-6px;bottom:auto;top:6px;border:0;border-right:7px solid #e2e8f0;border-block:5px solid transparent;transform:none}
 .mhqg .lab[data-beat-quest-lab]>.bql-tx{padding-block:0;padding-left:8px}.mhqg .lab[data-beat-quest-lab]>.bql-tx h3{font-size:16px;line-height:20px}.lab>.bql-tx p{line-height:18px}.mhqg .bqf-stage.lab>.bql-tx h3{grid-area:1/1}.mhqg .bqf-stage.lab>.bql-tx .kd{grid-area:2/1}.mhqg .lab[data-beat-quest-lab]>.bql-tx .st{grid-area:1/1;justify-self:end;font-size:13px;line-height:20px}.mhqg .bqf-stage.lab>.bql-tx .st [data-beat-quest-arm-stat]{display:none}.mhqg .bqf-stage.lab>.bql-tx .al{align-self:center}.mhqg .bqf-stage.lab[data-beat-quest-lab]>.bql-tx .at{grid-area:2/2;font-size:16px;line-height:18px}
 .bqc .shop.lab>.bql-tx>.y,.bqc .shop.ai.lab>.bql-tx>p:last-child{grid-area:1/2}.bqc .shop.lab>.bql-tx h3{grid-column:1}.bqc .shop.lab>.bql-tx .n~.n{display:none}}
@container bql (max-height:215px){.mhqg.crf .shop.uq.lab[data-beat-quest-lab]>*{--lt:70px}.mhqg.crf:not(.bqc) .shop.uq.lab>.bql-tx .y{font-size:11px;line-height:14px}}
/* 帯の下に絵を置く高さが残らない時(縦320で専用武器を作る所): 帯だけにする。品の絵は下の列に大きく出ている */
@container bql (max-height:105px){.mhqg.crf .shop.uq.lab[data-beat-quest-lab]>*{--lt:100cqh}.mhqg.crf .shop.uq.lab[data-beat-quest-lab]>:is(img,.bql-who,.bql-say){display:none}}
/* 武器の鍛冶場の低い欄: 帯は名前と型の2行。幅が狭い横は、型が2行になる分だけ帯を広げる */
@container bql (max-height:215px){.mhqg .mhqg-stage.wpn.lab[data-beat-quest-lab]>*{--lt:38px}.mhqg .mhqg-stage.wpn.lab .sub{display:none}.mhqg .mhqg-stage.wpn.lab .lean{top:20px}}
@container bql (max-height:215px) and (max-width:275px){.mhqg .mhqg-stage.wpn.lab[data-beat-quest-lab]>*{--lt:52px}.mhqg .mhqg-stage.wpn.lab .lean{white-space:normal;line-height:15px;word-break:auto-phrase}}
@media(max-width:340px) and (orientation:portrait){.mhqg .mhqg-stage.wpn.lab{min-height:134px}}
/* もっと低い時(縦320の防具): 右の端を品に全部使い、一言は博士と品の間に2行で */
@container bql (max-height:135px){.mhqg .lab .bql-say{max-width:36cqw;font-size:11px;line-height:1.3;padding:3px 4px;letter-spacing:-.3px}.mhqg .mhqg-stage.lab[data-beat-quest-lab]>:is(svg,img.wart),.mhqg :is(.bqf-stage,.shop).lab[data-beat-quest-lab]>img{left:72cqw;right:auto;width:27cqw;top:calc(var(--lt) + 3px);height:calc(94cqh - var(--lt) - 3px)}.mhqg .mhqg-stage.lab>.res,.mhqg .lab[data-beat-quest-lab] .bqf-res{top:auto;bottom:4px;font-size:14px;padding:1px 8px}.mhqg .mhqg-stage.lab>.go{right:auto;left:38cqw;bottom:4px}.mhqg .lab[data-beat-quest-lab] .bqf-res{left:auto;right:3cqw;bottom:6px}}
/* 総合力の帯: 装備と「成功」を隠さないよう、2行に詰める。低い縦の画面は札の列の上・横は絵の欄の下 */
@media(orientation:landscape),(max-height:699px){.mhqg[data-beat-quest-gear="arms"]:has(.lab)~.bqforce{display:grid;grid-template-columns:minmax(0,auto) auto;justify-content:center;align-items:baseline;column-gap:8px;padding:2px 8px 3px}.mhqg[data-beat-quest-gear="arms"]:has(.lab)~.bqforce:not(.wide){top:auto;bottom:318px}.mhqg[data-beat-quest-gear="arms"]:has(.lab)~.bqforce.wide{left:21%;width:min(300px,41%)}.mhqg[data-beat-quest-gear="arms"]:has(.lab)~.bqforce .one{font-size:13px;gap:4px}.mhqg[data-beat-quest-gear="arms"]:has(.lab)~.bqforce .one b{font-size:20px}.mhqg[data-beat-quest-gear="arms"]:has(.lab)~.bqforce .team{grid-column:1/-1;margin:0;padding:0;border:0;font-size:11px}}
/* 印は、鍛えている絵を見せた後に出る(useBeatQuestLabWork) */
.lab .bqf-res,.mhqg-stage.lab>.res{animation:bqlStamp .16s ease-out both}.mhqg:has(.lab)~.bqforce.live{animation-delay:.4s}@keyframes bqlStamp{0%{opacity:0;scale:1.5}100%{opacity:1;scale:1}}
@media(prefers-reduced-motion:reduce){.lab .bqf-res,.mhqg-stage.lab>.res{animation:none}}
/* 入口のボタンの絵 */
.bql-crest{position:relative;display:block;width:62px;height:62px;border-radius:50%;overflow:hidden;border:3px solid #d9a441;box-shadow:0 0 0 2px #3a2412;background:url(${BEAT_QUEST_LAB_BG}) 74% 22%/auto 300%}[data-rhythm-hub] .mhbh-utility .mhp-tile-pic .bql-crest img{position:absolute;left:50%;top:6%;width:120%;max-width:none;height:auto;max-height:none;transform:translateX(-50%)}`;
// 背景・博士・一言。「、」と空きの所だけで折る。target … 見ている物 / work … 鍛えている間 / result … うまくいった・いかなかった / rare … 珍しい物ができた / can … 今できるか / lack … 材料が足りないか
const BeatQuestLabCrew = ({ target = '', work = false, result = '', n = 0, rare = false, can = false, lack = false }) => {
  const [first] = React.useState(target), [at] = React.useState(() => Math.floor(Math.random() * 3));
  React.useEffect(() => { Object.values(BEAT_QUEST_LAB_ART).forEach((src) => { new Image().src = src; }); }, []); // 切り替えた時に、絵が遅れて出ないように
  const mood = work ? 'work' : result ? (result === 'fail' ? 'fail' : rare ? 'rare' : result === 'ok' || result === 'evolve' ? 'ok' : 'other') : lack ? 'lack' : can && target !== first ? 'ready' : 'open';
  const list = BEAT_QUEST_LAB_SAY[mood === 'other' ? 'ok' : mood], turn = mood === 'open' ? at : result ? n : [...target].reduce((s, c) => s + c.charCodeAt(0), 0);
  return (<><ViewCss>{BQL_CSS}</ViewCss><i className="bql-bg" aria-hidden="true" />
    <div className="bql-who"><div className="bql-fig"><img className={mood} src={BEAT_QUEST_LAB_ART[mood]} alt="イッサ博士" draggable={false} /></div></div>
    {list ? <p className="bql-say" role="status" data-beat-quest-lab-say={mood}>{list[turn % list.length].replace(/、/g, '、|').replace(/ /g, ' |').split('|').map((t, i) => <React.Fragment key={i}><span>{t.trim()}</span>{t.endsWith(' ') ? ' ' : ''}</React.Fragment>)}</p> : null}</>);
};
// 入口のボタンの絵(第6話の後)
const BeatQuestLabCrest = () => <span className="bql-crest"><ViewCss>{BQL_CSS}</ViewCss><img src={BEAT_QUEST_LAB_ART.open} alt="" draggable={false} /></span>;

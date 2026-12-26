// ==================== ビートクエスト: 長い名前と小さい画面 ====================
// 付けた名前は12字まで・Lv は2けた・技の名前は9字まである。4つの大きさ(横844×390・横568×320・縦390×844・縦320×568)で、
// 名前を「…」で切らず、札を味方と敵の顔に重ねないための決まりをまとめた。戦いは BQ_FIT_CSS、装備は BQG_FIT_CSS。
// 名前の字の幅(半角は 0.6)を --n で渡す。6字を超える名前は、同じ高さの中に2行で出す(.ln)
const beatQuestNmFit = (name) => {
  const n = Array.from(String(name || '')).reduce((a, ch) => a + (ch.charCodeAt(0) < 256 ? 0.6 : 1), 0);
  return { className: n > 6.1 ? 'nmf ln' : 'nmf', style: { '--n': Math.max(1, n), '--h': Math.max(1, Math.ceil(n / 2)) } };
};
// 技と EX の名前を折ってよい所。かな文字だけの名前は言葉の切れ目を道具が見つけられないので、頭の言葉と終わりの言葉をここに並べる(どちらにも無い名前は jaWrap のまま)
const BEAT_QUEST_NM_HEAD = /^(サイコ|トリック|スイーツ|ミルフィー|クリスマス|オフリィ|しっぽ|超ローリン|ローリン|超モッチ砲|ドラゴン|オン・|ソード・|村はずれ|ベロ|超針)(?=.{2})/;
const BEAT_QUEST_NM_TAIL = /^(.{2,}?)((?:クロス|コズミック)?(?:レイ|バン)|ビーム.?|キャノン|ライン|かぎづめ|クロウ|ウェーブ|フレア|タイフーン|ブレイク|ノヴァ|ゼロ|もんた|スラント|ナックル|アタック|ハエタタキ|ライトニング|ニング|レイド|サンダー|クラウド|スラップ|キック|キッス|コズミック|ライライ|はり手|おれこみ|ゲート|ブースト|ネーション|キネシス|インパクト)$/;
const beatQuestNmCut = (name) => { const s = String(name || ''), h = BEAT_QUEST_NM_HEAD.exec(s), t = h || Array.from(s).length < 5 ? null : BEAT_QUEST_NM_TAIL.exec(s), a = h ? h[0] : t ? t[1] : ''; return a ? <>{a}<wbr />{s.slice(a.length)}</> : jaWrap(name); };
// 送れる欄に「まだ下がある」印(data-more)を付ける ref。中身が替わった時も測り直す。印の見た目は BQG_FIT_CSS
const beatQuestMoreRef = (el) => {
  if (!el || el.__bqMore) return;
  const see = () => { const more = el.scrollHeight - el.clientHeight - el.scrollTop > 6; if (more !== el.hasAttribute('data-more')) el.toggleAttribute('data-more', more); };
  el.__bqMore = see; el.addEventListener('scroll', see, { passive: true });
  if (typeof ResizeObserver === 'function') new ResizeObserver(see).observe(el);
  if (typeof MutationObserver === 'function') new MutationObserver(see).observe(el, { childList: true, subtree: true, characterData: true });
  requestAnimationFrame(see);
};
const BQ_FIT_CSS = `
/* 味方の札の名前: 属性の印と Lv の残りの幅に、字の大きさを合わせる。長い名前は2行 */
.bqp-mem .nm{container-type:inline-size;--r:50px}
.bqp-mem .nm b.nmf{font-size:clamp(10px,calc((100cqw - var(--r))/var(--n)),13px);letter-spacing:-.02em}
.bqp-mem .nm b.nmf.ln{flex:1 1 0;white-space:normal;word-break:break-all;text-overflow:clip;overflow:visible;font-size:clamp(10px,calc((100cqw - var(--r))/var(--h)),10.5px);line-height:1.1;letter-spacing:-.08em;text-wrap:balance}
.bqp-party:has(.nmf.ln) .bqp-mem{padding-top:4px}.bqp-party:has(.nmf.ln) .bqp-mem .nm{min-height:23px;margin-bottom:1px} /* 2行の名前が1体でもいたら、3体とも名前の段を高くして、数字の段をそろえる */
@container bqcamp (max-width:700px) and (min-aspect-ratio:1/1){.bqp-mem .nm{--r:41px;gap:2px}.bqp-mem .nm small{font-size:9px;letter-spacing:-.05em}.bqv-camp .bqp-mem .nm svg{width:15px;height:15px}}
@container bqcamp (max-width:360px){.bqp-mem .nm{--r:22px}}
/* 行動の欄の見出し: 右のボタンの下へもぐらせない。入らない時は「名前の」と「行動」の間で折る */
.bqv-camp .bqv-panel .bqv-noted-head:has(.bqq-kn)>div:first-child:not(.bqq-kn){container-type:inline-size}
.bqv-camp .bqv-panel .bqv-noted-head h3:has(>.nmf){display:flex;flex-wrap:wrap;overflow:visible;white-space:normal;line-height:1.12;font-size:16px}
.bqv-noted-head h3 .nmf i{font-style:normal}.bqv-noted-head h3>.nmf{white-space:nowrap;font-size:clamp(10px,calc((100cqw - 9px)/var(--n)),16px);letter-spacing:-.02em}
.bqv-noted-head h3>.nmf+span{white-space:nowrap;font-size:clamp(11px,14cqw,16px)}
.bqv-noted-head h3>.nmf.ln{white-space:normal;text-wrap:balance;word-break:break-all;font-size:clamp(10px,calc((100cqw - 9px)/var(--h)),13px)}
.bqv-original-foe-head h3 .bqv-original-actor{overflow:visible;white-space:nowrap;font-size:clamp(10px,calc((100cqw - 9px)/var(--n)),1em)}
@container (max-width:110px){.bqv-noted-head h3>.nmf.ln i,.bqv-noted-head h3>.nmf.ln+span{display:none}.bqv-original-foe-head h3 .bqv-original-actor{display:none}.bqv-original-foe-head h3 .bqv-original-move{flex:0 1 auto;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;font-size:11px;line-height:1.15;letter-spacing:-.04em}} /* 敵の名前は上の帯に出ている。狭い時は技の名前だけを読める字で */
/* 防ぐ番の仲間の技: 名前が長くても、ガッツの数は必ず出す */
.bqv-camp .bqp-main .bqv-tech small.by{display:flex;min-width:0}.bqv-tech small.by span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bqv-tech small.by em{flex:none;font-style:normal}
.bqx-p .one small{text-wrap:balance}
.bqp-pred small i,.bqp-next small i{font-style:normal}
/* EXを撃つ: 見出しを切らず、説明を右で折る */
.bqv-camp .bqx-p .head.bqv-noted-head{grid-template-columns:auto minmax(0,1fr);gap:8px}.bqv-camp .bqx-p .bqv-noted-head h3{white-space:nowrap;overflow:visible}.bqv-camp .bqx-p .bqv-noted-head small{text-align:right;line-height:1.25;white-space:normal;text-wrap:balance;word-break:auto-phrase}
/* 技の場面の左上の札: 「名前の」と「技名」の間で折り、技の名前を切らない(横と敵の番は前からこの形) */
.mhqs.bqp .band{align-items:center}.mhqs.bqp .band em{white-space:normal;overflow:visible;text-overflow:clip;word-break:keep-all;overflow-wrap:anywhere;line-height:1.15}
@container bqps (max-aspect-ratio:1/1){.mhqs.bqp .band{padding-block:4px}}@container bqps (max-width:360px){.mhqs.bqp .band em{font-size:14px}} /* 縦は2行でも、下の敵の名前に掛けない */
/* 横: 敵の番の札は、次の攻撃の札と同じ右下へ。控えの2体は札の上に立たせ、どの顔にも重ねない */
.bqp-wide .bqp-next.now{left:auto;right:0;bottom:2cqh;transform:none;padding:4px 12px}.bqp-wide .bqp-next.now strong{font-size:26px}.bqp-wide .bqp-next.now img{width:32px;height:32px}
.bqp-wide .bqp-field.foeturn .bqp-allies :is(.p1,.p2,.p1.armed,.p2.armed,.p1.armed.hi,.p2.armed.hi){bottom:20cqh}
@container bqcamp (max-width:700px) and (max-height:380px) and (min-aspect-ratio:1/1){
 .bqp-wide .bqp-next.now{padding:2px 8px;gap:6px;bottom:1cqh}.bqp-wide .bqp-next.now strong{font-size:20px}.bqp-wide .bqp-next.now img{width:24px;height:24px}.bqp-wide .bqp-next.now small{font-size:10px;gap:3px}.bqp-wide .bqp-next.now .all{font-size:15px}
 /* 敵の番: 札の高さは変えず、「敵の攻撃」の下に技の名前を出す(この大きさだけ、右の見出しに技の名前が無い) */
 .bqp-wide .bqp-next.now>div{display:flex;flex-direction:column;justify-content:center;gap:1px}.bqp-wide .bqp-next.now>div>small{line-height:1}.bqp-wide .bqp-next.now>div>b{display:block;max-width:none;overflow:visible;font-size:11px;line-height:1.1}
 /* 味方の番: 下の1行に、左 = 敵から受ける数(味方の足もと)・右 = 与える数(敵の足もと)。隊と敵はその上に立たせ、顔に何も重ねない */
 .bqp-wide .bqp-next:not(.now){left:var(--bq-sl);right:auto;bottom:1cqh;padding:2px 8px;gap:5px}.bqp-wide .bqp-next:not(.now) small i{display:none}.bqp-wide .bqp-next:not(.now) img{width:22px;height:22px}.bqp-wide .bqp-next:not(.now) strong{font-size:min(16px,calc(116px/var(--n)))} /* けた数が多い時は字を詰めて、右の「倒せる?」に重ねない */
 .bqv-camp .bqp-wide .bqp-field .bqp-pred{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:1px 4px;right:4px;bottom:calc(1cqh + 3px)}.bqv-camp .bqp-field .bqp-pred small i{display:none}.bqp-field .bqp-pred .x{display:contents}.bqp-field .bqp-pred .x em{order:-1}.bqp-field .bqp-pred .x .cr{flex:0 0 100%;text-align:right}.bqp-field .bqp-pred:has(em) small:not(.cr){display:none}
 .bqv-camp .bqp-wide .bqp-field .bqp-pred b{font-size:min(20px,calc(160px/var(--n)));-webkit-text-stroke-width:4px}
 .bqp-wide .bqp-field:not(.foeturn) .bqp-allies .p0.p0{bottom:14cqh;height:min(62cqh,calc(86cqh - 57px))}.bqp-wide .bqp-field.foeturn .bqp-allies .p0.p0{height:min(68cqh,calc(98cqh - 57px))} /* 57px … 上の帯の下の端。名前が2行で場面が低くなっても、頭を帯に掛けない */
 .bqp-wide .bqp-field .bqp-allies :is(.p1,.p2,.p1.armed,.p2.armed,.p1.armed.hi,.p2.armed.hi){bottom:19cqh}
 /* 何戦目かの◇は左の端に縦に並べ、手前の味方の頭を空ける */
 .bqv-camp .bqp-wide .bqp-sub>.steps{position:absolute;left:-7px;top:2px;flex-direction:column}.bqv-camp .bqp-wide .bqp-sub>.steps+.tag{margin-left:82px}
 /* 順番の顔は右の端に縦に並べ、敵の頭を空ける。敵は頭が上の帯の下に収まる大きさ */
 .bqp-wide .bqp-order{flex-direction:column;right:4px;top:47px;gap:1px}.bqv-camp .bqp-wide .bqp-order img{width:18px;height:18px}.bqv-camp .bqp-wide .bqp-order .now img,.bqv-camp .bqp-wide .bqp-order img.now{width:24px;height:24px}
 .bqp-wide .bqp-foe-art{top:46px;height:67cqh;right:12px;width:48cqw}
 .bqp-wide .bqp-foe-art.bqfl{--z:calc(var(--sW)*.82cqh);height:var(--z);width:var(--z);right:auto;left:calc((var(--xW) - 4)*1cqw - var(--z)/2);top:calc(94cqh - var(--z)*.957)}
 .bqx-p .row.n3{gap:6px}.bqx-p .row.n3 .one{padding:0 1px 4px}.bqx-p .row.n3 b{font-size:11px}
}
/* 横844: 見込みの数を下げて、敵の口もとを空ける */
@container bqcamp (min-width:701px) and (min-aspect-ratio:1/1){.bqp-wide .bqp-next:not(.now){bottom:2cqh}.bqv-camp .bqp-wide .bqp-field .bqp-pred{bottom:calc(2cqh + 31px)}}
/* 縦: 敵の番の札を下げ、狙われた味方を少し上げる(スエゾーの口と舌に掛けない) */
@container bqcamp (min-height:656px) and (max-aspect-ratio:1/1){.bqp-main:not(.bqp-wide) .bqp-next.now{bottom:1.5cqh;padding-block:6px}.bqp-main:not(.bqp-wide) .bqp-field.foeturn .p0{bottom:9cqh}}
/* 縦の低い画面の敵の番: 札を下の端へ寄せ、狙われた味方はその上に立たせる */
@container bqcamp (max-height:655px) and (max-aspect-ratio:1/1){
 .bqp-main:not(.bqp-wide) .bqp-next.now{bottom:0;padding:1px 10px}.bqp-main:not(.bqp-wide) .bqp-next.now strong{font-size:20px}.bqp-main:not(.bqp-wide) .bqp-next.now img{width:24px;height:24px}
 .bqp-main:not(.bqp-wide) .bqp-field.foeturn .p0{bottom:18cqh;height:50cqh}
 .bqp-main:not(.bqp-wide) .bqp-field.foeturn .bqp-sub>.steps{position:absolute;left:-7px;top:0;flex-direction:column} /* 何戦目かの◇は左の端に縦に。手前の味方の頭を空ける */
 .bqp-main:not(.bqp-wide) .bqp-foe-art.bqfl{--z:calc(var(--sS)*.78cqh);top:calc(96cqh - var(--z)*.957)} /* ボスの頭を上の帯の下に出す */
 .bqp-main:not(.bqp-wide) .bqp-pred{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:1px 4px;right:6px;bottom:1cqh}.bqp-main:not(.bqp-wide) .bqp-pred small i{display:none}.bqp-main:not(.bqp-wide) .bqp-pred .x{flex:0 0 100%;margin:0}.bqp-main:not(.bqp-wide) .bqp-pred b{font-size:min(22px,calc(190px/var(--n)))} /* 見込みの数は足もとへ。クリティカルと「倒せる」は次の行 */
 .bqp-main:not(.bqp-wide) .bqp-field.foeturn .bqp-order{left:auto;right:4px;top:74px;flex-direction:column;gap:1px} /* 順番の顔は「苦手」の札の下に縦に。どちらの頭にもかけない */
 .bqv-camp .bqp-main:not(.bqp-wide) .bqp-field.foeturn .bqp-order img{width:18px;height:18px}.bqv-camp .bqp-main:not(.bqp-wide) .bqp-field.foeturn .bqp-order :is(.now img,img.now){width:24px;height:24px}
 .bqp-main:not(.bqp-wide) .bqp-field.foeturn .bqp-sub{right:8px}.bqp-main:not(.bqp-wide) .bqp-field.foeturn :is(.bqp-sub>.tag:first-of-type,.bqp-sub>.steps+.tag){left:auto;right:0;top:0}
}`;
// 装備: 枠の下の名前・見比べの表・送れる印
const BQG_FIT_CSS = `
.mhqg-slots figure .pv{word-break:keep-all;overflow-wrap:anywhere}
.mhqg .mhqg-slots.arms p{height:auto;min-height:14px;line-height:14px;letter-spacing:-.06em;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance}
.mhqg-who b.nmf{display:block;font-weight:900;overflow:hidden;text-overflow:ellipsis}.mhqg-who button:has(b.ln)>span{flex:1}.mhqg-who b.nmf.ln{white-space:normal;word-break:break-all;overflow:visible;font-size:10px;line-height:1.1;letter-spacing:-.06em}.mhqg .mhqg-who button:has(b.ln) :is(img,canvas){width:26px;height:26px}
@media(max-width:340px){.mhqg .mhqg-who button:has(b.ln){padding-inline:2px;gap:1px}.mhqg .mhqg-who b.nmf.ln{letter-spacing:-.08em}.mhqg .mhqg-who button:has(b.ln) :is(img,canvas){width:22px;height:22px}}
.mhqg-hero .see .lamp:has(.nmf.ln){display:inline-flex;align-items:center}.mhqg-hero .see .lamp:has(.nmf.ln) i{flex:none}.mhqg-hero .see .lamp .nmf.ln{white-space:normal;word-break:break-all;overflow:visible;font-size:10px;line-height:1.1;letter-spacing:-.06em;text-align:left}
.mhqg-story-diff>div{align-content:start}
.mhqg-compare{position:relative}.mhqg-compare>.mhqg-compare-actions{position:relative}
.mhqg-compare>.mhqg-compare-scroll[data-more]{-webkit-mask-image:linear-gradient(#000 calc(100% - 30px),#0004);mask-image:linear-gradient(#000 calc(100% - 30px),#0004)}
.mhqg-compare>.mhqg-compare-scroll[data-more]+.mhqg-compare-actions::before{content:'▼ 下に続き';position:absolute;z-index:2;left:50%;bottom:calc(100% + 1px);transform:translateX(-50%);padding:0 10px;background:#44392b;color:#fff0ce;font-size:11px;font-weight:900;line-height:18px;white-space:nowrap;pointer-events:none}`;
// 横の見比べ: 表の行を詰めて、特殊効果まで見せる
const BQG_FIT_WIDE_CSS = `
.mhqg .mhqg-compare .mhqg-compare-table.mhqg-compare-table :is(th,td){padding-block:1px}
.mhqg .mhqg-compare .mhqg-compare-table thead th :is(small,strong){display:inline;font-size:12px;letter-spacing:-.05em}.mhqg .mhqg-compare .mhqg-compare-table thead th small{margin-right:4px;color:#e2cda5}
.mhqg .mhqg-compare>.tools{padding-top:2px}`;

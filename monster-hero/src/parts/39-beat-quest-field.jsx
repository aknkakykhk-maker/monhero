// ==================== ビートクエスト: 戦いの並び(三角の陣) ====================
// 社長 r1226-271「味方と敵が位置も変」→ r1226-300 案1。左に味方の三角(番の子が手前・あとの2体がその奥)、右に敵。敵と味方の体を重ねない。
// 戦場(.bqp-field)の中の置き場所は、ここだけで決める。ほかのファイルに同じ所の決まりを書かない(前は4つのファイルで上書きし合っていた)。
//   大きさは戦場に対する%(幅 = cqw・高さ = cqh)。味方 --l 左 --b 足の高さ --w 幅 --h 高さ / 敵 --fb 足の高さ --fw 幅 --fh 高さ(山場の敵は --bw --bh・足の高さは --fbb。低い画面で、右下の見込みの字に足を掛けない高さ)/ 見込みの数 --pb 下からの位置 --pf 字の大きさ
//   背景の絵はどれも正方形で、上から73%より下は必ず地面(47枚を見て確かめた)。絵を戦場より大きく敷いて下へそろえ、奥の2体の足(--b)が必ず地面に乗る高さにしてある。
//   絵の置き方か --b を変える時は、地面の線 = 絵の高さ×27% を超えないこと
// 画面の形は4つ: 縦 / 縦の低い画面(高さ655まで) / 横 / 横の低い画面(700×380まで)
// 絵の下の空き(絵の一辺に対する割合)。影と赤い輪を、箱の下でなく足に合わせる。測り直す道具 = docs/progress/beat-quest-jin-2026-12-27/shoot.js --kinds
//   FOE … 元の絵(無い種族は 0.045・余白の無い絵は 0)/ MEM … 味方の動く絵(無い種族は 0。武器を体の横に持つと余白を詰めて焼くので 0)
const BEAT_QUEST_FOOT_GAP = Object.freeze({
  FOE: Object.freeze({ Tiger: 0.12, Plant: 0.135, Suezo: 0.1, Golem: 0.09, Oboro: 0.085, Mocchi: 0.07, Mitarashi: 0.06, Ark: 0.2, Iblis: 0.2, Eiki: 0, Yggdrasil: 0, Kuromy: 0, Illumine: 0, Orihime: 0, Jack: 0, DarkHenger: 0, MelWhip: 0, Ghost: 0, Dreamy: 0, Worm: 0, Durahan: 0, Kyubi: 0, Melody: 0, Henger: 0, Spooky: 0, Gigalon: 0, BqPhoenix: 0, BqMoo: 0 }),
  MEM: Object.freeze({ Ark: 0.17, Plant: 0.105, Golem: 0.1, Iblis: 0.08, Mocchi: 0.067, Oboro: 0.06, Floriel: 0.054, Undine: 0.022, Yaobikuni: 0.022 }),
});
const beatQuestFootGap = (T, sp, none) => ({ '--gap': Object.prototype.hasOwnProperty.call(T, sp) ? T[sp] : none });
const BEAT_QUEST_FIELD_CSS = `
.bqp-field{position:relative;flex:1 1 auto;min-height:0;overflow:hidden;container:bqpf / size;background:#3a3226;--pb:1.5cqh;--pf:32px;--fr:0px;--fb:20cqh;--fw:53cqw;--fh:55cqh;--bh:60cqh;--bw:62cqw}
.bqp-field::after{content:'';position:absolute;inset:auto 0 0;height:26%;background:linear-gradient(transparent,#1b120ab0);pointer-events:none}
.bqp-wide .bqp-field{grid-area:1/1}
.bqp-bg{position:absolute;inset:-30% 0 0;pointer-events:none;background:var(--bq-ch2-battle-bg,url('images/ui/beat-quest-battle/battle-bg.png')) center 100%/cover no-repeat}
.bqp-bg.mg{background-position:center 60%} /* 無限回廊の縦の絵は、床の始まりが上から6割。奥の壁と床の境を、立っているモンスターの後ろへ出す */
.bqp-wide .bqp-bg{inset:0;background-position:center var(--bq-bg-y,80%)}
/* 動く背景: 空の雲をゆっくり流し、手前を少しずらす。止まった一枚絵に見せない */
.bqp-bg i{position:absolute;background:inherit;will-change:transform}
.bqp-sky{inset:-4% -9% auto;height:calc(108%*var(--cut));--cut:.46;transform-origin:50% calc(50%/var(--cut));-webkit-mask-image:linear-gradient(#000 calc(18%/var(--cut)),transparent);mask-image:linear-gradient(#000 calc(18%/var(--cut)),transparent);animation:bqpSky 26s ease-in-out infinite alternate}
.bqp-near{inset:auto -5% -3%;height:calc(103%*var(--cut));--cut:.26;-webkit-mask-image:linear-gradient(transparent,#000 calc(20%/var(--cut)));mask-image:linear-gradient(transparent,#000 calc(20%/var(--cut)));transform-origin:50% 100%;animation:bqpNear 11s ease-in-out infinite alternate}
/* 動く層は、透けて見えない所を持たない大きさ(--cut)に切り詰める。中の絵は、切り詰める前と同じ大きさ・同じ場所(毎コマ重ね直す広さが、置いておくだけの熱になる) */
.bqp-bg i{overflow:hidden}.bqp-bg i::before{content:'';position:absolute;left:0;right:0;height:calc(100%/var(--cut));background:inherit}.bqp-sky::before{top:0}.bqp-near::before{bottom:0}
@media(prefers-reduced-motion:reduce){.bqp-bg i{animation:none}}
/* 技の演出が画面いっぱいを覆っている間(39-beat-quest-bout.jsx の印)は、裏を描かない */
[data-beat-quest-battle]:has(>.mhqs[data-bq-full])>.bqv-battle-lock{visibility:hidden}
/* ── 味方 ── */
.bqp-allies{position:absolute;inset:0;z-index:1;pointer-events:none}
.bqp-allies .f{position:absolute;left:calc(var(--bq-sl,0px) + var(--l));bottom:var(--b);width:var(--w);height:var(--h);transition:left .3s ease-out,bottom .3s ease-out,height .3s ease-out,width .3s ease-out}
.bqp-allies .p0{z-index:3;--l:3cqw;--b:6cqh;--w:44cqw;--h:34cqh}
.bqp-allies .p1{z-index:2;--l:1cqw;--b:35cqh;--w:23cqw;--h:20cqh}
.bqp-allies .p2{z-index:2;--l:27cqw;--b:35cqh;--w:23cqw;--h:20cqh}
.bqp-allies .solo{--l:0cqw;--w:50cqw;--h:42cqh}
.bqp-allies .p1.side{--l:3cqw!important} /* 体の横に持つ武器の先が、画面の左で切れないように。どの大きさでも同じ */
.foeturn .p0{--b:12cqh;--h:29cqh}.foeturn .solo{--h:40cqh}
/* 足もとの影: 絵の下の空き(--gap)の分だけ上げて、足に付ける */
.bqp-allies .f::before{bottom:calc(min(var(--w),var(--h))*var(--gap) - 3%)}.bqp-foe-art:not(.bqfl)::before{bottom:calc(min(var(--fw),var(--fh))*var(--gap) - 3%)}
/* 次に狙われる味方の足もとの赤い輪(全員に当たる技は全員) */
.bqp-allies .f.aim::before{left:9%;right:9%;bottom:calc(min(var(--w),var(--h))*var(--gap) - 5%);height:17%;border:3px solid #ff5b3d;border-radius:50%;background:radial-gradient(50% 50%,#140c06b8,#c9281a66 70%,#c9281a40);box-shadow:0 0 0 1px #3a0d06,inset 0 0 0 1px #3a0d06}
/* ── 敵 ── */
.bqp-foe-art{position:absolute;right:var(--fr);bottom:var(--fb);width:var(--fw);height:var(--fh)}
/* 山場の敵: 右の端にそろえ、横に広い敵は幅で縮める。--hw = 絵の体の半分の幅(BEAT_QUEST_FOE_STAGE の hw)・足は絵の上から95.7% */
.bqp-foe-art.bqfl{--z:min(calc(var(--bh)*var(--tall,1)),calc(var(--bw)/var(--hw)/2));width:var(--z);height:var(--z);right:auto;bottom:auto;left:calc(99.5cqw - var(--fr) - var(--z)*(var(--hw) + .5));top:calc(100cqh - var(--fbb,var(--fb)) - var(--z)*.957);transform-origin:50% 96%;pointer-events:none}
/* 縦の、横に広い敵(3 村はずれの手下・7 太鼓): 花や、ばちを持つ手が両側へ広く出るので、少し小さくし、奥の右の1体を左へ寄せて重ねない */
@container bqcamp (max-aspect-ratio:1/1){.bqp-field:has(:is([data-beat-quest-foe-stage="3"],[data-beat-quest-foe-stage="7"])){--bw:54cqw}.bqp-field:has(:is([data-beat-quest-foe-stage="3"],[data-beat-quest-foe-stage="7"])) .bqp-allies .p2{--l:23.5cqw}}
/* ── 左上の札(何戦目・苦手・印)と、次の敵の攻撃 ── 上の段 = 札・下の段 = 次の攻撃 */
.bqp-sub{position:absolute;z-index:4;left:10px;top:57px;max-width:62cqw;display:flex;flex-flow:row wrap;align-items:center;gap:3px}
.bqp-sub .steps{display:flex;gap:5px;padding:2px 1px}
.bqp-sub .steps i{width:10px;height:10px;transform:rotate(45deg);border:2px solid #fff0cb;background:#2b1d12;box-shadow:0 1px 2px #000a}
.bqp-sub .steps .done{background:#b99a62}.bqp-sub .steps .now{background:#e0402c;scale:1.25}
.bqp-sub .tag{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;font-size:11px;font-weight:800;line-height:1.35;white-space:nowrap;color:#fff1d2;border:0 solid transparent;border-image:url('images/ui/beat-quest-battle/battle-btn.png') 24 fill / 9px / 0 stretch}
.bqp-sub .tag.down{color:#e2c4ff}.bqp-sub .tag.up,.bqp-sub .tag.kill{color:#ffe25c}
/* 修行の最後のターン: 赤い木の札に金の数字 */
.bqp-sub .tag.last{color:#ffe25c;border-image-source:url('images/ui/beat-quest-battle/battle-threat.png')}.bqp-sub .tag b{font-size:13px;font-weight:900;line-height:1.15;font-variant-numeric:tabular-nums}
.bqp-sub::after{content:'';flex:0 0 100%;order:1}.bqp-sub>.bqp-next{order:2}
.bqp-next{display:flex;align-items:center;gap:6px;width:max-content;color:#fff0d8;border:0 solid transparent;border-image:url('images/ui/beat-quest-battle/battle-threat.png') 24 fill / 12px / 0 stretch}
.bqp-next small{display:flex;align-items:center;gap:3px;font-size:10px;font-weight:700;color:#ffd9bd;white-space:nowrap}
.bqp-next small i{font-style:normal}
.bqp-next .all{flex:none;font:900 13px/1 var(--bq-serif);color:#ffd9b0;white-space:nowrap}
.bqp-next strong{flex:none;font-weight:900;color:#ffb59c;white-space:nowrap;font-variant-numeric:tabular-nums}
.bqp-sub .bqp-next{margin-left:-10px;display:grid;grid-template-columns:auto auto;justify-content:start;gap:0 4px;padding:2px 9px 3px 6px}
.bqv-camp .bqp-sub .bqp-next :is(img,canvas){width:20px!important;height:20px!important;object-fit:contain}
.bqp-sub .bqp-next .bqv-dan{margin:0}
.bqp-sub .bqp-next>div{display:contents}
.bqp-sub .bqp-next>div>b{grid-column:1/-1;font:900 12px/1.12 "Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",sans-serif;white-space:nowrap} /* 明朝の無い端末で、英字だけ別の形にならないように */
.bqp-sub .bqp-next strong{grid-column:1/-1;font-size:15px;line-height:1.12}
/* 敵の番: 大きく下の真ん中に */
/* 大技の番: 同じ木の札の中に、炎の印と、守りの盾(暗い = まだ・光る = 受け止められる) */
.bqp-next.big strong{color:#ffe25c}.bqp-next .fire{flex:none;width:15px;height:16px;margin:-3px -1px 0 0;background:url('images/success/fx/peak-flame.webp') center/contain no-repeat}
.bqp-next.big small{color:#ffcf8a}
.bqp-next .guard{display:flex;align-items:center;gap:4px}.bqp-next .guard i{flex:none;width:13px;height:19px;background:url('images/ui/beat-quest-fx/cover-shield.webp') center/contain no-repeat;filter:grayscale(1) brightness(.62)}
.bqp-next .guard em{font:800 11px/1.2 'Noto Sans JP',sans-serif;font-style:normal;color:#ffd9bd;white-space:nowrap}
.bqp-next.ok .guard i{filter:drop-shadow(0 0 3px #8fe4ff) brightness(1.2)}.bqp-next.ok .guard em{color:#aeeaff}
.bqp-sub .bqp-next .guard{grid-column:1/-1}
.bqd-tag .bw{display:flex;align-items:center;gap:4px}.bqd-tag .bw>i:first-child{flex:none;width:12px;height:17px;background:url('images/ui/beat-quest-fx/cover-shield.webp') center/contain no-repeat;filter:grayscale(1) brightness(.62)}
.bqd-tag .bw.ok>i:first-child{filter:drop-shadow(0 0 3px #8fe4ff) brightness(1.2)}.bqv-camp .bqd-tag .bw small{color:#aeeaff;font-weight:800}.bqd-tag .fire{display:inline-block;width:13px;height:14px;margin:-3px 2px -2px 0;background:url('images/success/fx/peak-flame.webp') center/contain no-repeat}
/* 技の札の印: 赤い札でなく、手で描いた紙の札に盾 */
.bqv-camp .bqv-tech .bqp-brace{display:flex;align-items:center;gap:3px;padding:1px 8px 2px 6px;border-radius:0;background:none;border:0;border-image:url('images/ui/beat-quest-battle/battle-foe-note.png') 24 fill / 7px / 0 stretch;box-shadow:none;color:#1d4560;text-shadow:none;filter:drop-shadow(0 1px 1px #000a)}.bqv-tech .bqp-brace i{flex:none;width:10px;height:14px;background:url('images/ui/beat-quest-fx/cover-shield.webp') center/contain no-repeat}
@media(max-height:380px) and (orientation:landscape){.bqv-camp .bqp-main .bqv-techs:has(.bqp-brace){padding-top:17px}.bqv-camp .bqv-tech .bqp-brace{top:-15px;right:2px;gap:2px;padding:1px 6px 1px 4px;font-size:10px;line-height:14px}.bqv-tech .bqp-brace i{width:8px;height:11px}} /* 横の低い画面: 紙を小さくして上へずらし、技の名前に重ねない */
/* 大技を受け止めた場面: 弾けた光・「受け止めた！」・ボスに付く、割れた盾と「被ダメージ +30%」 */
.mhqs .brace-stamp{position:absolute;left:50%;top:41%;z-index:6;font:900 min(12cqw,15cqh,58px)/1 var(--bq-serif);color:#eafff2;-webkit-text-stroke:7px #14523a;paint-order:stroke;white-space:nowrap;opacity:0;transform:translate(-50%,-50%) rotate(-3deg);animation:bqpBrace .42s .75s ease-out forwards}
.mhqs .brace-burst{position:absolute;z-index:4;left:var(--bx,50%);top:var(--by,60%);width:min(62cqw,86cqh);aspect-ratio:1;background:url('images/success/fx/tag-burst.webp') center/contain no-repeat;opacity:0;transform:translate(-50%,-50%)}
.mhqs .brace-mark{position:absolute;z-index:6;left:var(--mx,72%);top:var(--my,62%);display:flex;align-items:center;gap:2px;opacity:0;transform:translate(-50%,-50%);white-space:nowrap;padding:3px 10px 4px 5px;color:#fff0d8;border:0 solid transparent;border-image:url('images/ui/beat-quest-battle/battle-threat.png') 24 fill / 12px / 0 stretch;filter:drop-shadow(0 2px 2px #000a);animation:bqpBrace .42s 1.1s ease-out forwards}
.mhqs .brace-mark>i{width:34px;height:50px;margin:-8px 0;background:url('images/ui/beat-quest-fx/open-shield.webp') center/contain no-repeat}
.mhqs .brace-mark>span{display:grid}.mhqs .brace-mark small{font-size:11px;font-weight:800;line-height:1.2;color:#ffd9bd}.mhqs .brace-mark b{font:900 24px/1 'Arial Black','Noto Sans JP',sans-serif;color:#ffe25c;-webkit-text-stroke:4px #3a1a0c;paint-order:stroke}
@media (orientation:landscape){.mhqs .brace-stamp{top:21%;left:47%}}
@keyframes bqpBrace{0%{opacity:0;transform:translate(-50%,-50%) scale(1.9) rotate(-5deg)}45%{opacity:1;transform:translate(-50%,-50%) scale(.94) rotate(-3deg)}100%{opacity:1;transform:translate(-50%,-50%) rotate(-3deg)}}
.bqp-next.now{position:absolute;z-index:5;left:50%;bottom:1.5cqh;transform:translateX(-50%);max-width:94cqw;padding:6px 16px}
.bqp-next.now>div>b{display:none}.bqp-next.now small{font-size:11px;gap:5px}.bqp-next.now strong{font-size:32px;line-height:1.1;color:#fff}.bqp-next.now .all{font-size:20px}
.bqv-camp .bqp-next.now :is(img,canvas){width:44px!important;height:44px!important;flex:none;object-fit:contain}
/* ── 番の順 ── */
.bqp-order{position:absolute;z-index:4;right:8px;top:57px;display:flex;align-items:center;gap:3px;--o:26px;--on:36px}
.bqv-camp .bqp-order .bqv-order-icon{position:relative;display:flex}
.bqv-camp .bqp-order img{width:var(--o);height:var(--o);object-fit:contain;border-radius:50%;border:2px solid #d8bd8b;background:#3a2b1e}
.bqv-camp .bqp-order img.foe{border-color:#e2684c;background:#54211a}
.bqv-camp .bqp-order .now img,.bqv-camp .bqp-order img.now{width:var(--on);height:var(--on);border-color:#ffdf6b}
/* ── この技の見込み ── 右下。1段目 = 見出しと「撃破」・2段目 = 数・3段目 = クリティカル */
.bqp-pred{position:absolute;z-index:4;right:8px;bottom:var(--pb);width:52cqw;display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:0 6px;text-align:right;color:#fff;pointer-events:none;animation:bqpPop .18s ease-out}
.bqp-pred small{font-size:11px;font-weight:800;color:#ffe7b4;text-shadow:0 1px 2px #000,0 0 3px #000;white-space:nowrap}
.bqp-pred small i{font-style:normal}
.bqp-pred b{flex:0 0 100%;order:2;font:900 min(var(--pf),calc(78cqw/var(--n)))/1 'Arial Black','Noto Sans JP',sans-serif;letter-spacing:-.02em;color:#ffe25c;-webkit-text-stroke:5px #3a1a0c;paint-order:stroke;font-variant-numeric:tabular-nums;white-space:nowrap}
.bqp-pred.heal b{color:#b9ffb0}
.bqp-pred.help b{font-size:min(20px,calc(96cqw/var(--n)))!important;line-height:1.2;white-space:normal;text-wrap:balance;-webkit-text-stroke-width:4px}
.bqp-pred.help b span{display:inline-block;white-space:nowrap}.bqp-pred.help b .sp:not(:last-child){margin-right:.3em} /* 効果の文は数字より長いので、2行までで収まる大きさにする */
.bqp-pred .x{display:contents}
.bqp-pred small.cr{order:3}.bqp-pred small.cr strong{margin-left:4px;font-size:15px;color:#ffe25c;font-variant-numeric:tabular-nums}
.bqp-pred:has(em) small:not(.cr){display:none} /* 「撃破」の札が出る時は見出しを出さず、敵の体に掛けない */
.bqp-pred em{order:1;white-space:nowrap;padding:1px 8px;font:900 13px/1.4 var(--bq-serif);font-style:normal;color:#fff;background:#b3261a;border:2px solid #ffe9c0;transform:rotate(-4deg)}
/* ── 縦の低い画面 ── */
@container bqcamp (max-height:655px) and (max-aspect-ratio:1/1){
 .bqp-field{--pb:1cqh;--pf:22px;--fb:26cqh;--fbb:30cqh;--fh:40cqh;--bh:42cqh}.bqp-bg{inset:0}
 .bqp-allies .p0{--l:2cqw;--b:6cqh;--h:36cqh}.bqp-allies .p1{--b:37cqh;--h:19cqh}.bqp-allies .p2{--l:25cqw;--b:37cqh;--h:19cqh}.bqp-allies .solo{--l:0cqw;--h:46cqh}
 .foeturn .p0{--b:15cqh;--h:32cqh}.foeturn .solo{--h:42cqh}
 .bqp-sub{top:47px;row-gap:2px}
 .bqp-order{top:45px;gap:1px;--o:22px;--on:28px}
 .bqp-pred em{padding:0 6px;font-size:11px;line-height:1.3}
 .bqp-next.now{bottom:0;padding:1px 10px}.bqp-next.now strong{font-size:20px}.bqv-camp .bqp-next.now :is(img,canvas){width:24px!important;height:24px!important}
}
/* 戦場が低い時(縦の低い画面と、技が多くて戦場が縮んだ縦): 次の攻撃は1行。技の名前は敵の番に出る */
@container bqpf (max-height:375px){
 .bqp-main:not(.bqp-wide) .bqp-sub .bqp-next{display:flex;padding:1px 8px 1px 6px}.bqv-camp .bqp-sub .bqp-next :is(img,canvas){width:16px!important;height:16px!important}
 .bqp-sub .bqp-next strong{font-size:13px}.bqp-sub .bqp-next :is(b,.bqv-dan),.bqp-sub .bqp-next small i{display:none}
 .bqp-main:not(.bqp-wide) .bqp-sub .bqp-next .guard em{display:none}
}
/* 技が4つになって、戦場がもっと縮んだ縦(味方の番): 奥の2体を下げて左右へ広げ、次の攻撃の帯に顔を掛けない。見込みは見出しと数を1行にし、敵の足に掛けない */
@container bqpf (max-height:210px){
 .bqp-main:not(.bqp-wide) .bqp-field:not(.foeturn) .bqp-sub .tag{padding:0 7px}
 .bqp-main:not(.bqp-wide) .bqp-field:not(.foeturn) .bqp-sub{top:47px;row-gap:2px}.bqp-main:not(.bqp-wide) .bqp-field:not(.foeturn) .bqp-order{top:45px;gap:1px;--o:22px;--on:28px}
 .bqp-main:not(.bqp-wide) .bqp-field:not(.foeturn) .bqp-allies .p0{--l:3cqw;--b:4cqh;--w:42cqw;--h:33cqh}.bqp-main:not(.bqp-wide) .bqp-field:not(.foeturn) .bqp-allies .p1{--l:-3cqw!important;--b:23cqh;--h:19cqh}.bqp-main:not(.bqp-wide) .bqp-field:not(.foeturn) .bqp-allies .p2{--l:29cqw;--b:23cqh;--h:19cqh}
 .bqp-main:not(.bqp-wide) .bqp-field:not(.foeturn) .bqp-foe-art{--fb:29cqh;--fbb:29cqh;--fh:34cqh;--bh:36cqh}
 .bqp-main:not(.bqp-wide) .bqp-field:not(.foeturn) .bqp-pred{--pb:2px;--pf:20px;gap:0 4px}.bqp-main:not(.bqp-wide) .bqp-field:not(.foeturn) .bqp-pred small{font-size:10px;line-height:1.1}.bqp-main:not(.bqp-wide) .bqp-field:not(.foeturn) .bqp-pred b{flex:0 0 auto;-webkit-text-stroke-width:4px}.bqp-main:not(.bqp-wide) .bqp-field:not(.foeturn) .bqp-pred em{padding:0 6px;font-size:11px;line-height:1.3}
}
/* 技や防御の札が多くて、戦場が150pxより低い縦: 絵は小さくしても消さない。敵は順番の顔の左・ダメージの札(--th = 札の上の端)の上に立たせる。EX の板を開いている時と戦利品を選ぶ時は、それぞれの決まり(39-beat-quest-ex-ui.jsx・39-beat-quest-loot.jsx) */
@container bqpf (max-height:149.9px){
 .bqv-camp .bqp-main:not(.bqp-wide,[data-bqlo],:has(.bqx-p)) .bqp-field .bqp-foe-art.bqp-foe-art{--th:52px;--fr:calc(136px - 26.5cqw);--fb:var(--th);--fh:calc(100cqh - var(--th) - 44px)}.bqv-camp .bqp-main:not(.bqp-wide,[data-bqlo],:has(.bqx-p)) .bqp-field .bqp-foe-art.bqfl{--fr:108px;--fbb:var(--th);--bh:calc(100cqh - var(--th) - 44px)}
}
/* もっと低い時(札の上に立つ所が無い): 味方3体を左へ寄せ、敵はダメージの札の左に並べる。敵の番の順番の顔は、札の裏に半分隠れるので出さない */
@container bqpf (max-height:127.9px){
 .bqv-camp .bqp-main:not(.bqp-wide,[data-bqlo],:has(.bqx-p)) .bqp-field .bqp-foe-art.bqp-foe-art{--fr:calc(50cqw + 2px);--fw:17cqw;--fb:5px;--fh:min(46px,100cqh - 70px)}.bqv-camp .bqp-main:not(.bqp-wide,[data-bqlo],:has(.bqx-p)) .bqp-field .bqp-foe-art.bqfl{--fr:calc(50cqw + 4px);--fbb:5px;--bh:min(50px,100cqh - 66px);--bw:20cqw}
 .bqv-camp .bqp-main:not(.bqp-wide,[data-bqlo],:has(.bqx-p)) .bqp-field .bqp-allies .f{--w:19cqw;--h:min(34px,100cqh - 72px)}.bqv-camp .bqp-main:not(.bqp-wide,[data-bqlo],:has(.bqx-p)) .bqp-field .bqp-allies .p0{--l:6cqw;--b:4px}.bqv-camp .bqp-main:not(.bqp-wide,[data-bqlo],:has(.bqx-p)) .bqp-field .bqp-allies .p1{--l:-3cqw!important;--b:12px}.bqv-camp .bqp-main:not(.bqp-wide,[data-bqlo],:has(.bqx-p)) .bqp-field .bqp-allies .p2{--l:15cqw;--b:12px}
 .bqv-camp .bqp-main:not(.bqp-wide,[data-bqlo],:has(.bqx-p)) .bqp-field.foeturn .bqp-order{display:none}
}
/* ── 横 ── 左に戦場、右に行動。順番の顔は右の端に縦、敵はその左 */
@container bqcamp (min-aspect-ratio:1/1){
 .bqp-field{--pb:3px;--pf:24px;--fr:34px;--fb:23cqh;--fbb:28cqh;--fw:38cqw;--fh:54cqh;--bh:57cqh;--bw:42cqw}
 .bqp-allies .p0{--l:9cqw;--b:5cqh;--w:32cqw;--h:52cqh}.bqp-allies .p1{--l:1cqw;--b:32cqh;--w:15cqw;--h:33cqh}.bqp-allies .p2{--l:34cqw;--b:32cqh;--w:15cqw;--h:33cqh}.bqp-allies .solo{--l:7cqw;--w:38cqw;--h:64cqh}
 .bqp-sub{left:calc(10px + var(--bq-sl,0px));top:47px;max-width:60cqw}.bqp-sub::after{display:none}
 .bqp-sub .bqp-next{margin-left:0;display:flex;gap:5px;padding:1px 8px}.bqp-sub .bqp-next strong{font-size:15px}.bqp-sub .bqp-next :is(b,.bqv-dan),.bqp-sub .bqp-next small i{display:none}.bqp-sub .bqp-next .guard em{display:none}
 .bqp-order{right:5px;top:48px;flex-direction:column;gap:1px;--o:22px;--on:28px}
 .bqp-next.now{left:auto;right:0;bottom:2cqh;transform:none;padding:4px 12px}.bqp-next.now strong{font-size:26px}.bqv-camp .bqp-next.now :is(img,canvas){width:32px!important;height:32px!important}
 .bqp-pred b{font-size:min(var(--pf),calc(60cqw/var(--n)))}
}
/* ── 横の低い画面 ── */
@container bqcamp (max-width:700px) and (max-height:380px) and (min-aspect-ratio:1/1){
 .bqp-field{--pf:20px;--fr:26px;--fb:25cqh;--fbb:27cqh;--fh:47cqh;--bh:51cqh}
 .bqp-allies .p0{--b:16cqh;--h:41cqh}.bqp-allies :is(.p1,.p2){--b:33cqh;--h:28cqh}.bqp-allies .solo{--h:52cqh}.foeturn .p0{--b:9cqh;--h:44cqh}
 .bqp-sub{bottom:2px;align-content:flex-start;pointer-events:none}.bqp-sub .bqp-next{position:absolute;left:-10px;bottom:0} /* 次の攻撃は左下。奥の2体の顔に掛けない */
 .bqp-order{right:3px;top:46px;--o:18px;--on:24px}
 .bqp-pred{gap:0 4px}.bqp-pred small{font-size:10px;line-height:1.1}.bqp-pred em{padding:0 6px;font-size:11px;line-height:1.3}.bqp-pred b{flex:0 0 auto;-webkit-text-stroke-width:4px}
 .bqp-next.now{padding:2px 8px;gap:6px;bottom:1cqh}.bqp-next.now strong{font-size:20px}.bqv-camp .bqp-next.now :is(img,canvas){width:24px!important;height:24px!important}.bqp-next.now small{font-size:10px;gap:3px;line-height:1}.bqp-next.now .all{font-size:15px}
 .bqp-next.now>div{display:flex;flex-direction:column;justify-content:center;gap:1px}.bqp-next.now>div>b{display:block;font:900 11px/1.1 var(--bq-serif);white-space:nowrap} /* この大きさだけ、右の見出しに技の名前が無い */
}
@container bqpf (max-width:310px) and (max-height:200px){.bqp-sub .bqp-next small{display:none}} /* 切り欠きで戦場が細い時: 顔と数だけにして、右の数に重ねない */
`;

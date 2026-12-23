// ==================== 戦術カード1枚の見た目(石板のカード) ====================
// 2026-12-22 社長「バトルカードの戦術カードも見た目ほしいね」。いまの青い四角 + 字だけを、絵のある石板のカードにする。
//   形 … 条件 = 右へ突き出た継ぎ手 / 行動(ブリーダー・モンスター) = 左がくぼんだ継ぎ手。並べると「〜なら ▶ 〜する」とかみ合う / 基本 = 上下がとがった石碑
//   縁 … N = 石 / R = 銀と青の金属 / SR = 金 + 虹の光
//   絵 … 戦術の意味が分かるアイコン(2026-12-22 社長)。部品75個の組み合わせで、82-card-tactics-art の対応表から作る。部品が届くまでは円盤石の絵で出す
// 出すのは全画面の一新の印(homeRefreshOn)が入の時だけ。印が切の間は、97-card-tactics-screen の今の見た目のまま。
// 一覧に246枚並ぶので、円盤石の地紋・内側の影・動きは、大きく見せる1枚(size="big")だけに付ける。

const CARD_TACTIC_LOOK_CAT = Object.freeze({
  cond: { label: '条件', deep: '#12294f', mid: '#2a5a9c', ink: '#cfe4ff' },
  base: { label: '基本', deep: '#4a2a0c', mid: '#a4691f', ink: '#ffe6b8' },
  breeder: { label: 'ブリーダー', deep: '#33164f', mid: '#7a45ad', ink: '#ecd8ff' },
  monster: { label: 'モンスター', deep: '#4d1210', mid: '#ab3a28', ink: '#ffd9cc' },
});
// 段(強さ違い)の印。同じ絵のカードを見分けるために、絵の右下に大きく出す
const CARD_TACTIC_TIER_UNIT = Object.freeze({ foeLife: '%', myLife: '%', selfLife: '%', myHand: '枚', foeHandGe: '枚', foeHandLe: '枚', myHandLe: '枚', myDeck: '枚', foeDeck: '枚', guardN: '枚', myDiscard: '枚', gutsN: '枚', myAlive: '体', foeAlive: '体' });
const cardTacticTier = (card) => (typeof card.v === 'number' ? `${card.v}${CARD_TACTIC_TIER_UNIT[card.g] || ''}` : '');
const CARD_TACTIC_WAIT_IMG = 'images/home-refresh/ui/disc.webp';

// カードの外の形(種類ごと)。値はカードの箱(5:7)に対する割合なので、同じ大きさの箱にそのまま clip-path で使える。
//   パックで後ろから光らせる時(87-card-pack-stone)も、ここを読む。形を変える時はここだけ直す
const CARD_TACTIC_SHAPE = Object.freeze({
  cond: 'polygon(0 3%,3% 0,92% 0,95% 3%,95% 43%,100% 50%,95% 57%,95% 97%,92% 100%,3% 100%,0 97%)',
  base: 'polygon(0 3.5%,30% 3.5%,37% 0,63% 0,70% 3.5%,100% 3.5%,100% 96.5%,70% 96.5%,63% 100%,37% 100%,30% 96.5%,0 96.5%)',
  breeder: 'polygon(0 14%,3% 7%,9% 2%,18% 0,82% 0,91% 2%,97% 7%,100% 14%,100% 97%,97% 100%,3% 100%,0 97%,0 57%,5% 50%,0 43%)',
  monster: 'polygon(0 9%,10% 0,90% 0,100% 9%,100% 91%,90% 100%,10% 100%,0 91%,0 57%,5% 50%,0 43%)',
});
// 銀と虹の照り。一覧では絵の背景に混ぜて貼る(重ねる部品を増やさない)
const CARD_TACTIC_GLOSS = Object.freeze({ R: 'linear-gradient(115deg,#fff0 34%,#cfe6ff52 44%,#fff0 50%,#cfe6ff2e 56%,#fff0 64%)', SR: 'linear-gradient(115deg,#ff7ac800 18%,#ff7ac820 30%,#ffe27a28 40%,#7dffc820 50%,#7ab8ff28 60%,#c78bff20 70%,#c78bff00 82%)' });
// 絵の窓の地: 種類の色の石。左上から光が当たる
const CARD_TACTIC_GROUND = 'linear-gradient(170deg,#ffffff26,#fff0 40%,#0000004d),url("images/home-refresh/ui/stone.webp") 60px 10px/150px,linear-gradient(var(--m),var(--d))';
// 一覧では、カードの幅を1回だけ測って --cw(幅の100分の1)で渡す。1枚ずつ幅を見る仕組み(container query)は、描き足す時の配置が3倍重かった(2026-12-22)。
//   狭い時の決まりは、一覧(.tcg の data-q = N・R の中身の幅 / data-qs = SR の中身の幅)と、1枚だけ出す所(container)の両方へ同じ中身を出す
const CARD_TACTIC_NARROW = Object.freeze([105, 84, 73]);
const cardTacticNarrow = (w, body) => {
  const each = body.match(/[^{}]+\{[^{}]*\}/g).map((r) => { const [sel, dec] = r.split(/(?=\{)/); return sel.split(/,(?![^(]*\))/).map((x) => { const t = x.trim(), at = t.startsWith('.tcc[') ? t : `.tcc ${t}`; return `.tcg[data-q~="${w}"] ${at.replace('.tcc', '.tcc:not([data-r="SR"])')},.tcg[data-qs~="${w}"] ${at.replace('.tcc', '.tcc[data-r="SR"]')}`; }).join(',') + dec; });
  return `@container (max-width:${w}px){${body}}\n${each.join('')}`;
};
const CARD_TACTIC_FRAMES = Object.freeze({ condN: 'images/card-tactics/frame/cond-N.webp', condR: 'images/card-tactics/frame/cond-R.webp', breederN: 'images/card-tactics/frame/breeder-N.webp', breederR: 'images/card-tactics/frame/breeder-R.webp', monsterN: 'images/card-tactics/frame/monster-N.webp', monsterR: 'images/card-tactics/frame/monster-R.webp' });
const CARD_TACTIC_FLAT = Object.freeze(['cond', 'breeder', 'monster'].flatMap((c) => ['N', 'R'].map((r) => [c, r])));
const cardTacticFlat = (sel) => `.tcg .tcc:is([data-c="cond"],[data-c="breeder"],[data-c="monster"]):not([data-r="SR"]) ${sel}`;
const CARD_TACTIC_LOOK_CSS = `
.tcc{--rim:linear-gradient(150deg,#b9c4ba,#76857b 30%,#4c5850 60%,#98a59b);--rw:4.2%;position:relative;display:block;width:100%;aspect-ratio:5/7;text-align:left;color:#fff;background:none;border:0;padding:0}
.tcc[data-r="R"]{--rim:linear-gradient(150deg,#f2f8ff,#86a5cc 18%,#36557f 40%,#dcebff 52%,#5c7fae 72%,#24436e 88%,#cfe2fb)}
.tcc[data-r="SR"]{--rim:linear-gradient(150deg,#fff6c9,#e8ae3a 16%,#8e5a12 34%,#ffe89a 47%,#f08bd0 58%,#8ab8ff 68%,#8ff0c0 77%,#ffe27a 88%,#a86c1a);--rw:5.2%}
${Object.entries(CARD_TACTIC_SHAPE).map(([c, sh]) => `.tcc[data-c="${c}"]{--sh:${sh}}`).join('\n')}
${Object.entries(CARD_TACTIC_LOOK_CAT).map(([c, v]) => `.tcc[data-c="${c}"]{--d:${v.deep};--m:${v.mid};--k:${v.ink}}`).join('\n')}
.tcn{white-space:nowrap}.tcc-line,.tcc-desc{word-break:keep-all;overflow-wrap:anywhere;text-wrap:wrap}
.tcc-rim,.tcc-in{position:absolute;clip-path:var(--sh)}
.tcc-rim{inset:0;background:url("images/home-refresh/ui/stone.webp") 0 0/180px,var(--rim)}
.tcc-in{inset:calc(var(--rw)*.74) var(--rw);display:flex;flex-direction:column;container-type:inline-size;background:url("images/home-refresh/ui/stone.webp") 30px 20px/200px,linear-gradient(var(--m),var(--d) 74%)}
.tcc[data-c="base"] .tcc-in{padding:0 0 2.5%}
.tcc-art{position:relative;flex:1 1 0;min-height:38%;background:${CARD_TACTIC_GROUND}}
.tcc[data-r="R"] .tcc-art{background:${CARD_TACTIC_GLOSS.R},${CARD_TACTIC_GROUND}}
.tcc[data-r="SR"] .tcc-art{background:${CARD_TACTIC_GLOSS.SR},${CARD_TACTIC_GROUND}}
/* アイコン: 主役は窓の真ん中、添える物・矢印・だれの印は窓の四すみ。大きさは窓の高さに合わせるので、窓の形が変わっても端で切れない */
.tci{position:absolute;z-index:1;inset:0}
/* 石に彫ったくぼみ。主役はくぼみの中に置き、小さい印は、いびつな丸い彫り跡にはめこむ(上からシールを貼ったように見せない) */
.tcc .tci::before{content:"";position:absolute;left:50%;top:9%;height:86%;aspect-ratio:1.12;transform:translateX(-50%);border-radius:47% 53% 51% 49%/52% 48% 53% 47%;background:radial-gradient(closest-side,var(--lit,#fff3d63d),#fff3d61f 60%,#0000003d);box-shadow:inset 2px 4px 7px #000b,inset -1px -2px 2px #ffffff24}
.tcc:is([data-c="monster"],[data-c="base"]){--lit:#ffeccb80}
.tcc .tci.has-sub::before{left:40%}
.tci-p{position:absolute;aspect-ratio:1;background-repeat:no-repeat;background-position:center}
.tci-s{${CARD_TACTIC_ICON_SHEET ? `background-image:url("${CARD_TACTIC_ICON_SHEET}");` : ''}background-size:1000% 800%}
.tci .m1{left:50%;top:10%;height:86%;transform:translateX(-50%)}
.tci.has-sub .m1{left:40%;top:8%;height:80%}
.tci .m2{height:58%}.tci .m2.k0{right:47%;top:10%}.tci .m2.k1{left:47%;top:34%}
.tci .m3{height:54%}.tci .m3.k0{left:50%;top:4%;transform:translateX(-50%)}.tci .m3.k1{right:50%;top:42%}.tci .m3.k2{left:50%;top:42%}
.tci .sub{right:3%;bottom:3%;height:46%}
.tci.has-tier .sub{bottom:auto;top:5%;height:46%}
.tci .mod{right:3%;top:3%;height:42%}
.tci .ban{right:4%;bottom:3%;height:48%}
.tci .side{left:2%;bottom:3%;height:36%}
.tcc .tci :is(.sub,.mod,.ban,.side){border-radius:46% 54% 50% 50%/55% 47% 53% 45%;background-color:#0000005c;box-shadow:inset 1px 2px 4px #000a,inset -1px -1px 1px #ffffff1f}
.tcc .tci :is(.mod,.side){border-radius:53% 47% 45% 55%/48% 54% 46% 52%}
/* 逆の意味は、彫り跡の色でも分ける(絵の矢じりはどちらも灰色の石で、小さいと上と下を見まちがえた): 上 = 緑 / 下 = 紫 / 自分 = 明るい砂色 / 相手 = 暗い赤 */
.tci .up{background-color:#33693a!important}.tci .down{background-color:#643a86!important}
.tci .me{background-color:#bfae82!important}.tci .foe{background-color:#43120f!important}
.tcc .tci :is(.up,.down,.me,.foe){box-shadow:inset 2px 3px 5px #000b,inset -1px -2px 2px #ffffff3d}
:is(.tcr,.tcg-ic) .tci :is(.up,.down,.me,.foe){border-radius:53% 47% 45% 55%/48% 54% 46% 52%;box-shadow:inset 1px 1px 2px #0009}
.tcc[data-c="cond"] :is(.sub,.mod,.ban){right:7%}
.tcc[data-c="base"] .tci .mod{top:9%}
/* 種類の札が長い2つは、右上の印を札の下へ下げる */
.tcc:is([data-c="breeder"],[data-c="monster"]) .tci .mod{top:20%;height:38%}.tcc:is([data-c="breeder"],[data-c="monster"]) .tci.has-tier .sub{top:20%;height:40%}
.tcc:is([data-c="breeder"],[data-c="monster"]) .tci.has-sub .mod{height:34%}.tcc:is([data-c="breeder"],[data-c="monster"]) .tci.has-sub:not(.has-tier) .sub{height:43%}
.tcc-art{border-bottom:2px solid var(--m)}
.tcc[data-size="big"] .tcc-art::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 0 1px #0009,inset 0 2px 5px #000a}
.tcc-top{position:absolute;z-index:2;left:calc(var(--cq,1cqw)*7);top:calc(var(--cq,1cqw)*3.5);display:flex;align-items:center;gap:0;height:max(15px,calc(var(--cq,1cqw)*13));font-weight:900;line-height:1}
.tcc[data-c="base"] .tcc-top{top:calc(var(--cq,1cqw)*7.5);left:calc(var(--cq,1cqw)*3)}
.tcc-top b{display:flex;align-items:center;height:100%;padding:0 max(4px,calc(var(--cq,1cqw)*3.4));font-size:max(11px,calc(var(--cq,1cqw)*9.6));font-weight:900;color:#1b221e;background:#c0cac2;border-radius:3px 0 0 3px}
.tcc[data-r="R"] .tcc-top b{color:#fff;background:#2f6cc8}
.tcc[data-r="SR"] .tcc-top b{color:#3a2100;background:#f6c856}
.tcc-top i{display:flex;align-items:center;height:100%;padding:0 max(4px,calc(var(--cq,1cqw)*3.2));font-size:max(10px,calc(var(--cq,1cqw)*7.6));font-style:normal;white-space:nowrap;color:var(--k);background:var(--d);border-radius:0 3px 3px 0}
.tcc-tier{position:absolute;z-index:2;right:calc(var(--cq,1cqw)*5);bottom:calc(var(--cq,1cqw)*4);padding:.08em .22em .1em;border-radius:4px;background:#0a0d14e6;font-size:max(15px,calc(var(--cq,1cqw)*15));font-weight:900;line-height:1;font-variant-numeric:tabular-nums;color:#fff}
.tcc[data-c="cond"] .tcc-tier{right:calc(var(--cq,1cqw)*10)}
.tcc-tier small{font-size:.58em;font-weight:900}
.tcc-body{position:relative;flex:none;min-height:30%;display:flex;flex-direction:column;justify-content:center;padding:calc(var(--cq,1cqw)*4) calc(var(--cq,1cqw)*6) calc(var(--cq,1cqw)*6) calc(var(--cq,1cqw)*8)}
.tcc[data-c="cond"] .tcc-body{padding:calc(var(--cq,1cqw)*4) calc(var(--cq,1cqw)*9) calc(var(--cq,1cqw)*6) calc(var(--cq,1cqw)*6)}
.tcc:is([data-size="big"],[data-r="SR"]) .tcc-body::before{content:"";position:absolute;right:calc(var(--cq,1cqw)*-9);bottom:calc(var(--cq,1cqw)*-16);width:calc(var(--cq,1cqw)*62);height:calc(var(--cq,1cqw)*62);background:url("images/home-refresh/ui/disc.webp") 50%/contain no-repeat;opacity:.2}
.tcc-line{position:relative;display:block;font-size:max(10px,calc(var(--cq,1cqw)*9.6));font-weight:900;line-height:1.3;text-shadow:0 1px 2px #000c}
.tcc-line[data-n="2"]{font-size:max(10px,calc(var(--cq,1cqw)*8.8))}
.tcc-line[data-n="3"]{font-size:max(10px,calc(var(--cq,1cqw)*8));line-height:1.24}
/* 狭い時(縦320の一覧・パックの4列)は、一文の代わりに短い「カードの名前」を出す。もっと狭い時は種類の字を外す(形と色で分かる) */
.tcc-name{display:none}
@container (max-width:165px){.tcc-desc{display:none}}
${cardTacticNarrow(105, '.tcc-line:not(.tcc-name){display:none}.tcc-name{display:block;font-size:10px;line-height:1.25;letter-spacing:-.07em}.tcc-body{padding:3px 1px 5px 6px!important}.tcc[data-c="cond"] .tcc-body{padding-right:calc(var(--cq,1cqw)*5.5)!important}.tcc-top i{padding:0 3px}')}
${cardTacticNarrow(84, '.tcc-body{padding:3px 1px 4px 4px!important}.tcc-art{min-height:10%}.tcc-top i{display:none}.tcc-tier{font-size:14px}.tcc-name{line-height:1.14}')}
/* パックの結果の小さい並び(幅79pxまで)は、字が入りきらないので絵・レア度・段だけ。押すと詳しい窓で全文 */
${cardTacticNarrow(73, '.tcc-body{display:none}.tcc-name{display:none}.tcc-art{border:0}.tcc-top b{border-radius:3px}')}
.tcc[data-size="big"] .tcc-body{min-height:42%;justify-content:flex-start;padding:calc(var(--cq,1cqw)*4.6) calc(var(--cq,1cqw)*7) calc(var(--cq,1cqw)*5)}
.tcc[data-size="big"] .tcc-line{font-size:calc(var(--cq,1cqw)*8.2);line-height:1.2;color:var(--k)}
.tcc[data-size="big"] .tcc-line[data-n="2"],.tcc[data-size="big"] .tcc-line[data-n="3"]{font-size:calc(var(--cq,1cqw)*6.8)}
.tcc-desc{position:relative;margin-top:calc(var(--cq,1cqw)*2.4);padding-top:calc(var(--cq,1cqw)*2.4);border-top:1px solid #ffffff3d;font-size:max(11px,calc(var(--cq,1cqw)*4.8));font-weight:700;line-height:1.45;color:#fff}
.tcc[data-size="big"] .tcc-top{height:calc(var(--cq,1cqw)*9.4)}.tcc[data-size="big"] .tcc-top b{font-size:calc(var(--cq,1cqw)*7)}.tcc[data-size="big"] .tcc-top i{font-size:calc(var(--cq,1cqw)*5)}
.tcc[data-size="big"][data-c="cond"] .tcc-body{padding-right:calc(var(--cq,1cqw)*10)}
.tcc[data-own="0"]{filter:grayscale(1) brightness(.5)}
.tcc-count,.tcc-mark{position:absolute;z-index:3;right:5%;top:3%;padding:2px 5px;border-radius:4px;font-size:11px;font-weight:900;line-height:1.1;background:#0a0d14;color:#ffe9a0}
/* 「メイン」「サブ」の札は、レア度と種類の反対側(右上)。下の名前には重ねない */
.tcc-mark{background:#0c6b46;color:#fff}
.tcc[data-c="base"] :is(.tcc-count,.tcc-mark){top:8%}
/* 持っている枚数を出すカードは、右上の印をその下へ下げる */
.tcc.tcc[data-many] .tci .mod{top:21%;height:37%}.tcc.tcc[data-many] .tci.has-tier .sub{top:21%;height:39%}
.tcc.tcc[data-many][data-c="base"] .tci .mod{top:26%;height:36%}
.tcc[data-mark] .tcc-top i{display:none}.tcc.tcc[data-many][data-mark][data-c="base"] .tci .mod{top:32%;height:34%}.tcc[data-mark] .tcc-top b{border-radius:3px}
button.tcc{cursor:pointer}button.tcc:active{transform:translateY(2px)}
/* 銀(R)と虹(SR)の表面。止まった絵なので重ね合わせの計算はしない */
.tcc[data-size="big"]:is([data-r="R"],[data-r="SR"]) .tcc-art::before{content:"";position:absolute;z-index:0;inset:0;background:${CARD_TACTIC_GLOSS.R}}
.tcc[data-size="big"][data-r="SR"] .tcc-art::before{background:${CARD_TACTIC_GLOSS.SR}}
.tcc[data-r="SR"] .tcc-art{border-color:#ffd86b}
.tcc[data-r="R"] .tcc-art{border-color:#a9c8f0}
.tcc[data-size="big"]{filter:drop-shadow(0 8px 10px #000a)}
.tcc[data-size="big"][data-r="SR"] .tcc-art::before{inset:-10% -60%;animation:tcc-foil 3.6s linear infinite}
@keyframes tcc-foil{from{transform:translateX(-34%)}to{transform:translateX(34%)}}
@media(prefers-reduced-motion:reduce){.tcc[data-size="big"][data-r="SR"] .tcc-art::before{animation:none}}
/* セットの1行の札: 条件は右へ突き出し、行動は左がくぼむ */
.tcr{--b:#8d9b91;position:relative;flex:1 1 0;min-width:0;min-height:50px;padding:2px;border:0;text-align:left;color:#fff;background:var(--b)}
.tcr[data-r="R"]{--b:linear-gradient(120deg,#e9f3ff,#5c7fae 40%,#cfe2fb 60%,#36557f)}
.tcr[data-r="SR"]{--b:linear-gradient(120deg,#fff3b0,#e8ae3a 35%,#f08bd0 55%,#8ab8ff 72%,#ffe27a)}
.tcr[data-c="cond"]{--sh:polygon(0 0,calc(100% - 8px) 0,calc(100% - 8px) 32%,100% 50%,calc(100% - 8px) 68%,calc(100% - 8px) 100%,0 100%);clip-path:var(--sh)}
.tcr:not([data-c="cond"]){--sh:polygon(0 0,100% 0,100% 100%,0 100%,0 68%,8px 50%,0 32%);clip-path:var(--sh);margin-left:-5px}
.tcr>span{position:relative;display:flex;align-items:center;gap:5px;min-height:46px;overflow:hidden;clip-path:var(--sh);background:linear-gradient(var(--m),var(--d))}
.tcr:not([data-c="cond"])>span{padding-left:5px}
.tcr[data-c="cond"]>span{padding-right:11px}
.tcr-ic{position:relative;flex:none;align-self:stretch;width:46px;min-height:46px;overflow:hidden;background:#0000003d}
.tcr-ic .tci{inset:2px 1px auto;height:42px}
.tcr[data-n="3"] b{font-size:10px;line-height:1.2}
.tcr b{min-width:0;flex:1;padding:3px 2px 3px 0;font-size:11px;font-weight:900;line-height:1.25;text-shadow:0 1px 2px #000c}
.tcr em{position:absolute;left:0;top:0;padding:1px 3px;font-size:10px;font-weight:900;font-style:normal;line-height:1.1;background:#0a0d14;color:#e8efe9}
.tcr:not([data-c="cond"]) em{left:5px}
.tcr[data-r="R"] em{background:#1f55ac;color:#fff}.tcr[data-r="SR"] em{background:#eeb13a;color:#3a2100}
/* 詳しい窓: 縦は上にカード・下に説明 / 横は左右。--tcv = 画面の高さ(縦横ボタンで回した横では、端末の幅が高さになる) */
.tcd{--tcv:var(--mh-vh);display:flex;flex-direction:column;align-items:center;gap:12px;width:100%;max-width:340px;max-height:100%}
.tcd-card{flex:none;width:min(272px,calc((var(--tcv) - 210px)*5/7))}
.tcd-side{display:flex;flex-direction:column;gap:6px;width:100%;padding:10px 12px 12px;border-radius:12px;background:#0d1915;box-shadow:inset 0 0 0 1px #5d7168;color:#fff}
.tcd-side b{font-size:13px;font-weight:900;line-height:1.4;color:#ffe9a0}
.tcd-side .tcd-desc{display:none}
.tcd-side p{font-size:11px;font-weight:700;line-height:1.45;color:#d8e2da}
[data-mh-view-rotation="true"] .tcd{--tcv:100vw}
${rfLand('R .tcd{flex-direction:row;max-width:620px;gap:18px;justify-content:center}R .tcd-card{width:min(230px,calc((var(--tcv) - 34px)*5/7))}R .tcd-side{flex:1 1 0;min-width:0}')}
/* 1番低い横画面は、長い効果の文がカードに入らないので、右の説明に出す */
${rfLand('R .tcd .tcc-desc{display:none}R .tcd-side .tcd-desc{display:block;font-size:12px;color:#fff}R .tcd .tcc[data-size="big"] .tcc-body{min-height:26%;justify-content:center}', 360)}
/* カードの外で使うアイコン(デッキ登録の戦い方など): 石のくぼみに置いた1個 */
.tcg-ic{position:relative;display:inline-block;flex:none;overflow:hidden;border-radius:9px;vertical-align:middle;background:${CARD_TACTIC_GROUND};box-shadow:inset 0 0 0 1px #0009,inset 0 1px 0 1px #ffffff2b}
.tcg-pair{display:flex;align-items:center;min-width:0}
/* 横の低い画面で左の列に出す、カードランクの札 */
.tcl-side{display:none}
${rfLand('R .tcl-side{display:block;align-self:start}R .tcl-in{display:none}')}
/* 種類の札 */
.tcg-tabs{position:sticky;top:0;z-index:5;margin:0 -4px 6px;padding:3px 4px 7px;background:var(--ct-bar,#12241d);box-shadow:0 4px 6px -2px #0009}
.tcg-tabs,.tcg-tabrow{gap:5px!important}
:is(.tcg-tabs,.tcg-tabrow)>button{min-width:0;padding-left:0;padding-right:0}
.tcg .tcc{--cq:calc(var(--cw)*.916)}.tcg .tcc[data-r="SR"]{--cq:calc(var(--cw)*.896)}
.tcg .tcc-in{container-type:normal}
/* 一覧の条件・ブリーダー・モンスターの N と R: 形の切り抜き(clip-path)をやめ、ふちは焼いた絵(tools/card/tactic-art/frames.js)を上に重ねる。
   中身は四角のまま、角だけ丸めてふちの下に隠す。見た目は切り抜いた物と同じで、送る時の重さがおよそ半分になる(2026-12-22) */
${CARD_TACTIC_FLAT.map(([c, r]) => `.tcg .tcc[data-c="${c}"][data-r="${r}"] .tcc-rim{background:url("${CARD_TACTIC_FRAMES[c + r]}") 0 0/100% 100%}`).join('\n')}
${cardTacticFlat('.tcc-rim')}{z-index:2;clip-path:none;pointer-events:none}
${cardTacticFlat('.tcc-in')}{clip-path:none;background:none}
/* くぼみと主役は、広いカードや横の画面でカードの外へ 2〜3% 出る。四角い切り抜きだけ残して隠す */
${cardTacticFlat('.tcc-art')}{overflow:clip}
/* 中身を上下 1px ずつふちの下へ潜らせる(端数の位置に来たカードで、ふちとの間に線が出ないように)。中の物の位置は変えない */
${cardTacticFlat('.tcc-in')}{top:calc(var(--rw)*.74 - 1px);bottom:calc(var(--rw)*.74 - 1px)}
${cardTacticFlat(':is(.tci,.tcc-top)')}{margin-top:1px}
.tcg[data-q~="73"] .tcc:not([data-c="base"]):not([data-r="SR"]) .tci{margin-bottom:1px}
${cardTacticFlat('.tcc-body')}{min-height:calc(30% + .4px);border-bottom:1px solid var(--d)}
${cardTacticFlat('.tcc-body')}{background:url("images/home-refresh/ui/stone.webp") 30px 100%/200px,linear-gradient(var(--m),var(--d) 74%) 0 100%/100% calc(var(--cw)*131.3) no-repeat}
.tcg .tcc[data-c="cond"]:not([data-r="SR"]) .tcc-art{padding-right:4.2%;background-clip:content-box;border-image:linear-gradient(90deg,var(--ln,var(--m)) 95.8%,#0000 95.8%) 1}.tcg .tcc[data-c="cond"][data-r="R"]{--ln:#a9c8f0}
.tcg .tcc[data-c="cond"]:not([data-r="SR"]) .tcc-body{margin-right:calc(var(--cw)*3.85);padding-right:calc(var(--cw)*4.394)}
.tcg[data-q~="105"] .tcc[data-c="cond"]:not([data-r="SR"]) .tcc-body{padding-right:calc(var(--cw)*1.188)!important}
.tcg .tcc[data-c="cond"]:not([data-r="SR"]) :is(.tcc-art){border-radius:calc(var(--cw)*3) 0 0 0}.tcg .tcc[data-c="cond"]:not([data-r="SR"]) .tcc-body{border-bottom-left-radius:calc(var(--cw)*3)}
.tcg .tcc[data-c="monster"]:not([data-r="SR"]) .tcc-art{border-radius:calc(var(--cw)*11) calc(var(--cw)*11) 0 0/calc(var(--cw)*13.4) calc(var(--cw)*13.4) 0 0}.tcg .tcc[data-c="monster"]:not([data-r="SR"]) .tcc-body{border-radius:0 0 calc(var(--cw)*11) calc(var(--cw)*11)/0 0 calc(var(--cw)*13.4) calc(var(--cw)*13.4)}
.tcg .tcc[data-c="breeder"]:not([data-r="SR"]) .tcc-art{border-radius:calc(var(--cw)*17) calc(var(--cw)*17) 0 0/calc(var(--cw)*19) calc(var(--cw)*19) 0 0}.tcg .tcc[data-c="breeder"]:not([data-r="SR"]) .tcc-body{border-radius:0 0 calc(var(--cw)*3) calc(var(--cw)*3)}
.tcg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
${rfLand('R .tcg{grid-template-columns:repeat(4,minmax(0,1fr))}')}
.tcg-n,.tcg-c{display:block;white-space:nowrap}
.tcg-c{margin-top:2px;font-size:11px;font-weight:700;font-variant-numeric:tabular-nums}
/* 行の左右の小さなボタン */
.tcw{display:flex;align-items:center;gap:3px;padding:3px;border-radius:9px;background:#0d1915;box-shadow:inset 0 0 0 1px #47574f}
.tcw[data-on="0"] .tcr{filter:grayscale(1) brightness(.6)}
.tcw-on{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;width:24px;min-height:50px;font-size:13px;font-weight:900;line-height:1;color:#ffe9a0}
.tcw-on i{width:12px;height:12px;border-radius:50%;background:#26302b;box-shadow:inset 0 1px 2px #000,0 0 0 1px #6f857a}
.tcw-on[data-card-tactic-row-on="1"] i{background:#6fe39a;box-shadow:inset 0 1px 0 #fff9,0 0 0 1px #0c6b46}
.tcw-mv{flex:none;display:flex;flex-direction:column}
.tcw-mv button{width:26px;height:27px;font-size:12px;line-height:1;color:#d8e2da}.tcw-mv button:disabled{opacity:.25}
.tcw-x{flex:none;width:26px;min-height:50px;font-size:16px;font-weight:900;color:#b6c3ba}
@media(max-width:359px){.tcg-n{font-size:10px;letter-spacing:-.04em}.tcg-c{font-size:10px}.tcr[data-n="3"] .tcr-ic{position:absolute;left:0;top:0;height:100%;width:60%;opacity:.3;background:none}.tcr[data-n="3"]>span{padding-left:6px}.tcr[data-n="3"] em{display:none}.tcw-on,.tcw-mv button,.tcw-x{width:21px}.tcr-ic{width:38px}.tcr-ic .tci{height:36px;top:6px}.tcr b{font-size:10px}}
`;
const cardTacticLookStyle = () => {
  if (typeof document === 'undefined' || document.getElementById('mh-card-tactic-look')) return;
  const tag = document.createElement('style');
  tag.id = 'mh-card-tactic-look';
  tag.textContent = CARD_TACTIC_LOOK_CSS;
  document.head.appendChild(tag);
};
const cardTacticLookVars = (cat) => { const c = CARD_TACTIC_LOOK_CAT[cat] || CARD_TACTIC_LOOK_CAT.cond; return { '--d': c.deep, '--m': c.mid, '--k': c.ink }; };
const cardTacticLen = (s) => { const n = [...String(s || '')].length; return n <= 14 ? 1 : n <= 22 ? 2 : 3; };

// カードの幅は狭いので、jaWrap の切れ目に加えて、助詞のあとでも折ってよいことにする(「倒れるときだけ/守る」「特殊技で/まゆに」)
const CARD_TACTIC_WRAP_MORE = /(以上(?=た)|攻撃して(?=いない)|してきた|ている(?=相手)|できない(?=相手|味方)|できなく(?=する)|カード[がと]|\d番(?=[一-龠])|\d枚(?=ガ)|上がった|吸い取る」の|同時」の|攻撃」の|半分」の|回避(?=されない|させない)|いない(?=とき)|いる(?=とき)|そうな(?=とき)|受けたら|攻撃(?=できない)|攻撃が|だけ|しか|から|特殊技で|まゆに|相手に|先に|相手の|数で|をただに|といっしょに|弱っていたら|この(?=モンスター|ターン)|[をがはでの](?=[一-龠ァ-ヶ\d]))(?=[^\u200b、。)」\s])/g;
// 折ってよい所は幅0の空白(U+200B)のまま字に入れる(HTML の文字列で返す)。数字や記号のある言葉だけは、ブラウザがそこで折るので、折らない箱に入れる。
//   言葉ごとに箱を作ると、一覧を描く時の配置が重かった。同じ文は1度だけ計算する
const cardTacticWrapMemo = new Map();
const cardTacticEsc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cardTacticWrap = (text) => {
  const t = String(text ?? '');
  if (cardTacticWrapMemo.has(t)) return cardTacticWrapMemo.get(t);
  const out = jaWrapPoints(t).replace(CARD_TACTIC_WRAP_MORE, '$1\u200b').replace(/(\d[%枚体]?)\u200b(?=以[上下])/g, '$1').split('\u200b')
    .map((seg) => ([...seg].length <= 8 && /[^ぁ-ゖァ-ヶー一-龠]/.test(seg) ? `<span class="tcn">${cardTacticEsc(seg)}</span>` : cardTacticEsc(seg))).join('\u200b');
  cardTacticWrapMemo.set(t, out);
  return out;
};

// アイコン1つ(HTML の文字列)。小さい時は1つにまとめた絵の中の場所を出し、大きい時だけ部品ごとの大きい絵を読む
const cardTacticPart = (id, at, big) => {
  const url = id === 'self' ? CARD_TACTIC_WAIT_IMG : big ? CARD_TACTIC_ICON_BIG[id] : '';
  if (url) return `<i class="tci-p ${at}" style="background-image:url(${url});background-size:contain"></i>`;
  const k = CARD_TACTIC_ICON_PARTS.indexOf(id);
  return `<i class="tci-p tci-s ${at}" style="background-position:${(k % 10) / 9 * 100}% ${Math.floor(k / 10) / 7 * 100}%"></i>`;
};
const CARD_TACTIC_MOD = Object.freeze({ '^': 'up', v: 'down', '!': 'ban' });
const cardTacticIconHtml = (r, tier, big) => {
  if (!r) return `<span class="tci">${cardTacticPart('self', 'm1', big)}</span>`;
  const [main, mod, n, sub, side] = r;
  return `<span class="tci${sub ? ' has-sub' : ''}${tier ? ' has-tier' : ''}">${Array.from({ length: n }, (_, k) => cardTacticPart(main, n === 1 ? 'm1' : `m${n} k${k}`, big)).join('')}${sub ? cardTacticPart(sub, 'sub', big) : ''}${mod ? cardTacticPart(CARD_TACTIC_MOD[mod], mod === '!' ? 'ban' : `mod ${CARD_TACTIC_MOD[mod]}`, big) : ''}${side ? cardTacticPart(side, `side ${side}`, big) : ''}</span>`;
};
const cardTacticIconFor = (card) => (CARD_TACTIC_ICON_READY ? cardTacticIconOf(card) : null);
// アイコンの先読み。戦術カードの id の配列を渡すと、その大きい絵と一覧用の1枚を先に読む(パックを開ける画面が、めくる前に呼ぶ)
//   返す値は、読み終わりを待つ約束(読めなくても必ず終わる)。同じ絵は1度だけ読み、読めなかった絵は次に呼んだ時に読み直す
const cardTacticWarmed = new Map(); // パス → { im, done }。絵を持ち続けて、めくる時に読み直しにならないようにする
const cardTacticIconWarm = (ids) => {
  if (typeof Image !== 'function' || !homeRefreshOn() || !CARD_TACTIC_ICON_READY) return Promise.resolve();
  const urls = new Set(CARD_TACTIC_ICON_SHEET ? [CARD_TACTIC_ICON_SHEET] : []);
  (Array.isArray(ids) ? ids : []).map(cardTacticOf).filter(Boolean).forEach((c) => {
    for (const m of cardTacticIconHtml(cardTacticIconFor(c), '', true).matchAll(/url\(([^)]+)\)/g)) urls.add(m[1]); // 実際に出す中身から拾うので、部品の組み合わせが変わってもずれない
  });
  return Promise.all([...urls].map((u) => {
    if (!cardTacticWarmed.has(u)) {
      const im = new Image();
      im.decoding = 'async';
      const done = new Promise((ok) => { im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(ok); im.onerror = () => { cardTacticWarmed.delete(u); ok(); }; });
      cardTacticWarmed.set(u, { im, done });
      im.src = u;
    }
    return cardTacticWarmed.get(u).done;
  })).then(() => {});
};
// カードの中身(HTML の文字列)。同じカードは1度だけ作る。中身は決まった表の字だけで、書く時に必ず cardTacticEsc を通す
//   一覧に100枚以上並ぶので、部品を1つずつ組み立てずに一度に入れる。texts … 'both'(幅は CSS が見る)/ 'line' / 'name' / 'none'(一覧で幅が分かっている時)
const cardTacticInnerMemo = new Map();
const cardTacticInner = (card, big, texts) => {
  const key = `${card.id}|${big ? 'b' : texts}`;
  if (cardTacticInnerMemo.has(key)) return cardTacticInnerMemo.get(key);
  const tier = cardTacticTier(card), line = card.line || card.name;
  const row = (t, cls, attr = '') => `<b ${attr}data-n="${cardTacticLen(t)}" class="tcc-line${cls}">${cardTacticWrap(t)}</b>`;
  const html = `<span class="tcc-rim" aria-hidden="true"></span><span class="tcc-in"><span class="tcc-art">${cardTacticIconHtml(cardTacticIconFor(card), tier, big)}${tier ? `<span class="tcc-tier">${tier.replace(/\D+$/, '')}<small>${tier.replace(/^\d+/, '')}</small></span>` : ''}</span>`
    + `<span class="tcc-top"><b>${card.r}</b><i data-card-tactic-cat="${card.cat}">${(CARD_TACTIC_LOOK_CAT[card.cat] || {}).label || ''}</i></span>`
    + `<span class="tcc-body">${big ? row(card.name, '', 'data-card-tactic-line ') + `<span data-card-tactic-desc class="tcc-desc">${cardTacticWrap(card.desc)}</span>` : `${texts === 'both' || texts === 'line' ? row(line, '', 'data-card-tactic-line ') : ''}${texts === 'both' || texts === 'name' ? row(card.name, ' tcc-name', 'aria-hidden="true" ') : ''}`}</span></span>`;
  cardTacticInnerMemo.set(key, html);
  return html;
};


// 1枚。size … 'small'(一覧・パックの並び: 絵 + レア度 + 短い一文)/ 'big'(パックで大きく出る時・くわしく: 絵 + 名前 + 効果)
const CardTacticTexts = React.createContext(null); // 一覧(CardTacticGrid)が、幅に合う文の種類を渡す: [N・R, SR]
const CardTacticCard = ({ card, size = 'small', owned = true, count = 0, mark = '', onClick = null, ...rest }) => {
  cardTacticLookStyle();
  const texts = React.useContext(CardTacticTexts);
  const big = size === 'big';
  const html = cardTacticInner(card, big, texts ? texts[card.r === 'SR' ? 1 : 0] : 'both') + (count > 1 ? `<span class="tcc-count">×${Number(count)}</span>` : '') + (mark ? `<span class="tcc-mark">${cardTacticEsc(mark)}</span>` : '');
  const Tag = onClick ? 'button' : 'div';
  return <Tag type={onClick ? 'button' : undefined} onClick={onClick || undefined} className="tcc" data-c={card.cat} data-r={card.r} data-size={size} data-own={owned ? undefined : '0'} data-many={count > 1 || mark ? '' : undefined} data-mark={mark ? '' : undefined} {...rest} dangerouslySetInnerHTML={{ __html: html }}/>;
};
// 部品として置くアイコン(行の札・戦い方)
const CardTacticIcon = ({ card, recipe = null }) => <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: cardTacticIconHtml(CARD_TACTIC_ICON_READY ? recipe || cardTacticIconOf(card) : null, card && cardTacticTier(card), false) }}/>;
// セットの行の札(条件・行動)
const CardTacticChip = ({ card, name, onClick, ...rest }) => {
  cardTacticLookStyle();
  const c = card || { cat: 'monster', r: 'N' };
  return (
    <button type="button" onClick={onClick} className="tcr" data-n={cardTacticLen(name)} data-c={c.cat} data-r={c.r} style={cardTacticLookVars(c.cat)} {...rest}>
      <span><span className="tcr-ic"><CardTacticIcon card={card}/></span><b style={JA_WRAP_STYLE} dangerouslySetInnerHTML={{ __html: cardTacticWrap(name) }}/><em>{c.r}</em></span>
    </button>
  );
};
// 詳しい窓: 大きいカード + 使い方の一言。カードの下に閉じるボタン
const CardTacticDetailNew = ({ card, onClose }) => (
  <div data-card-tactic-detail={card.id} role="dialog" aria-modal="true" aria-label={card.name} onClick={onClose} className="fixed inset-0 z-[96] flex items-center justify-center bg-black/80 p-4" style={cardSafePad('1rem')}>
    <div onClick={(e) => e.stopPropagation()} className="tcd">
      <div className="tcd-card"><CardTacticCard card={card} size="big"/></div>
      <div className="tcd-side">
        <b data-card-tactic-detail-line style={JA_WRAP_STYLE}>{jaWrap(card.line || card.name)}</b>
        <p className="tcd-desc" style={JA_WRAP_STYLE}>{jaWrap(card.desc)}</p>
        <p style={JA_WRAP_STYLE}>{jaWrap(`${card.phase ? `${CARD_TACTIC_PHASE_TEXT[card.phase]}。` : ''}${CARD_TACTIC_CAT_TEXT[card.cat] || ''}`)}</p>
        <PlateButton thin data-card-tactic-detail-close onClick={() => { Audio_.fgSe.tap(); onClose && onClose(); }}>閉じる</PlateButton>
      </div>
    </div>
  </div>
);

// セットの1行: 番号と入切のランプ・条件の札・行動の札・上下・外す
const CardTacticRowNew = ({ db, row, i, n, onChange, onMove, onRemove, onPickC, onPickA, why = '' }) => (
  <div>
    <div data-card-tactic-row={i} className="tcw" data-on={row.on ? '1' : '0'}>
      <button type="button" data-card-tactic-row-on={row.on ? '1' : '0'} aria-pressed={!!row.on} aria-label={`${i + 1}行目を使う`} className="tcw-on" onClick={() => { Audio_.fgSe.tap(); onChange({ ...row, on: !row.on }); }}>{i + 1}<i/></button>
      <CardTacticChip data-card-tactic-row-c card={cardTacticOf(row.c)} name={cardTacticRowName(db, row, 'c')} onClick={onPickC}/>
      <CardTacticChip data-card-tactic-row-a card={cardTacticOf(row.a)} name={cardTacticRowName(db, row, 'a')} onClick={onPickA}/>
      <span className="tcw-mv">
        <button type="button" aria-label="上へ" disabled={i === 0} onClick={() => onMove(-1)}>▲</button>
        <button type="button" aria-label="下へ" disabled={i >= n - 1} onClick={() => onMove(1)}>▼</button>
      </span>
      <button type="button" aria-label="外す" data-card-tactic-row-remove className="tcw-x" onClick={onRemove}>×</button>
    </div>
    {why && <p data-card-tactic-row-why={i} className="px-6 pt-0.5 text-[10px] font-bold leading-snug text-slate-400" style={JA_WRAP_STYLE}>{`賢さに数えない(${why})`}</p>}
  </div>
);

// カードの並び。開いた時は24枚だけ描き、残りは手すきの時に少しずつ描いておく(送ってから描くと、その間が重い)。下の端が近づいたらすぐ足す
//   (画面から遠いカードを visibility や content-visibility で消すと、出し入れの描き直しでかえって重かった)
//   印が切の時は、今までどおり全部を一度に並べる
const CARD_TACTIC_STEP = 24, CARD_TACTIC_IDLE = 27;
const cardTacticScroller = (el) => el.closest('.mh-scroll,.overflow-y-auto'); // 送る枠。先に足す余白は、この枠を基準にした時だけ効く
const cardTacticFitText = (w) => (w <= CARD_TACTIC_NARROW[2] ? 'none' : w <= CARD_TACTIC_NARROW[0] ? 'name' : 'line');
const cardTacticFitMarks = (w) => CARD_TACTIC_NARROW.filter((x) => w <= x).join(' ');
const CardTacticGridNew = ({ cards, face }) => {
  cardTacticLookStyle();
  const [n, setN] = useState(CARD_TACTIC_STEP);
  const [w, setW] = useState(0); // カード1枚の幅(px)。一覧で1回だけ測る
  const box = useRef(null), end = useRef(null);
  const more = n < cards.length;
  React.useLayoutEffect(() => {
    const el = box.current;
    const read = () => { const x = parseFloat(getComputedStyle(el).gridTemplateColumns) || 0; if (x) setW((v) => (Math.abs(v - x) < 0.05 ? v : x)); };
    read();
    if (typeof ResizeObserver !== 'function') return undefined;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => { // 手すきに続きを描く
    if (!w || !more) return undefined;
    const go = () => setN((v) => v + CARD_TACTIC_IDLE);
    const idle = typeof window.requestIdleCallback === 'function';
    const id = idle ? window.requestIdleCallback(go, { timeout: 400 }) : setTimeout(go, 60);
    return () => (idle ? window.cancelIdleCallback(id) : clearTimeout(id));
  }, [w, more, n]);
  useEffect(() => { // 下の端が近い
    if (!w || !more || !end.current || typeof IntersectionObserver !== 'function') return undefined;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) setN((v) => v + CARD_TACTIC_STEP); }, { root: cardTacticScroller(end.current), rootMargin: '700px 0px' });
    io.observe(end.current);
    return () => io.disconnect();
  }, [w, more, n]);
  // 続きを足す時は、足した分だけ作る(前に作った物は同じ物を渡すので、描き直されない)
  const made = useRef({});
  if (made.current.face !== face || made.current.cards !== cards) made.current = { face, cards, list: [] };
  if (w && made.current.list.length < Math.min(n, cards.length)) made.current.list = made.current.list.concat(cards.slice(made.current.list.length, n).map(face));
  const inner = (sr) => w * (sr ? 0.896 : 0.916);
  return (
    <CardTacticTexts.Provider value={useMemo(() => [cardTacticFitText(inner(false)), cardTacticFitText(inner(true))], [w])}>
      <div ref={box} className="tcg" data-q={cardTacticFitMarks(inner(false))} data-qs={cardTacticFitMarks(inner(true))} style={{ '--cw': `${w / 100}px` }}>{w ? made.current.list : null}</div>
      {more && <div ref={end} aria-hidden="true" style={{ height: 1 }}/>}
    </CardTacticTexts.Provider>
  );
};
const CardTacticGrid = (props) => (homeRefreshOn() ? <CardTacticGridNew {...props}/> : <div className="grid grid-cols-3 gap-1.5">{props.cards.map(props.face)}</div>);
// 種類の札(条件・基本・ブリーダー・モンスター)で切り替える一覧。札に枚数を出す。開いた種類だけ並べる
const CARD_TACTIC_CATS = Object.freeze(['cond', 'base', 'breeder', 'monster']);
const CardTacticCatList = ({ cards, face, countOf, start = 'cond', scroll = false }) => {
  cardTacticLookStyle();
  const [cat, setCat] = useState(() => (cards.some((c) => c.cat === start) ? start : (cards[0] || {}).cat || start));
  const box = useRef(null);
  const open = (id) => { Audio_.fgSe.tap(); setCat(id); const el = box.current && (scroll ? box.current.lastElementChild : box.current.closest('.mh-scroll')); if (el) el.scrollTop = 0; };
  const shown = cards.filter((c) => c.cat === cat);
  return (
    <div ref={box} data-card-tactic-cats={cat} className={scroll ? 'flex min-h-0 flex-1 flex-col' : ''}>
      <ScreenTabs className={scroll ? 'tcg-tabrow' : 'tcg-tabs'} value={cat} onChange={open} items={CARD_TACTIC_CATS.map((id) => ({ id, color: CARD_TACTIC_LOOK_CAT[id].mid, label: <><span className="tcg-n">{CARD_TACTIC_LOOK_CAT[id].label}</span><small className="tcg-c">{countOf(cards.filter((c) => c.cat === id))}</small></> }))}/>
      <div data-card-tactic-scroll={scroll ? '' : undefined} className={scroll ? 'min-h-0 flex-1 overflow-y-auto pb-3' : ''}>
        {shown.length ? <CardTacticGrid key={cat} cards={shown} face={face}/> : <p className="py-6 text-center text-[13px] font-bold" style={JA_WRAP_STYLE}>{jaWrap('この種類は全部持っています')}</p>}
      </div>
    </div>
  );
};
// 横の低い画面だけ、左の列に出すカードランクの札
const CardTacticLevelSide = ({ children }) => { cardTacticLookStyle(); return <div className={`tcl-side ${SCREEN_PANEL_CLASS} py-2`}>{children}</div>; };
// ---- デッキ登録(98)で使う部品 ----
// 戦い方のアイコン。id … attack / guard / save / disrupt / custom(自分で細かく決める)
const CardTacticStyleIcon = ({ id, size = 40 }) => {
  cardTacticLookStyle();
  return <span className="tcg-ic" aria-hidden="true" data-card-tactic-style-icon={id} style={{ width: Math.round(size * 1.15), height: size, ...cardTacticLookVars('base') }}><CardTacticIcon recipe={CARD_TACTIC_STYLE_ICONS[id] || null}/></span>;
};
// 「もし・なら」の1組。セットの行と同じ、かみ合う2枚の札。onPress を渡すと、押した札のカードを渡す(全文の窓 CardTacticDetail を開く用)
const CardTacticPair = ({ db, row, onPress = null }) => {
  cardTacticLookStyle();
  const c = cardTacticOf(row.c), a = cardTacticOf(row.a);
  const go = (card) => (onPress && card ? () => { Audio_.fgSe.tap(); onPress(card); } : undefined);
  return <div className="tcg-pair"><CardTacticChip card={c} name={cardTacticRowName(db, row, 'c')} onClick={go(c)}/><CardTacticChip card={a} name={cardTacticRowName(db, row, 'a')} onClick={go(a)}/></div>;
};

// ===== モンヒロ事件簿の見た目「革の本と封ろう」(社長 r1226-018「事件簿のボタン古いね」・r1226-024 案A) =====
// 事件簿の一覧・事件のページ・読む画面・表紙・その中の窓のボタンを、1冊の革の本にそろえる。
//   板 … 革の表紙。左に背の溝、金の箔押し、下に紙の束。押すと紙の束がつぶれて沈む
//   主 … 赤い革 + 明るい箔 / 押せない … 箔が落ち、紙の束が無い
//   選択肢 … 横に寝かせた薄い本。選ぶと赤い封ろうが押される
//   上の道具 … 本からのぞく見出しの革。入れると赤くなり、長く引き出される
// 絵は images/ui/casebook/(革のしぼ・飾り罫・封ろう。tools/art/casebook-materials.py で描く)。色は下の地の色で変える
// ここは見た目だけ。押した先の動き・保存・台本には触らない。
// 「序章を読む」(イベントのお話の共用の画面)は xmas_story_ のお話だけに当てる(70-bootstrap.jsx。ほかのお話は変えない)
const CASEBOOK_PLATE = '.mh-nv-btn:not(.tool,.mh-nv-boot-btn,.mh-nv-top>*,.mh-nv-present-tabs>*,.sm,.vol),.mh-nve-btn:not([data-lite]),.mh-nvm-btn,.mh-nvd-btn,.mh-cb .mhg-plate,.mh-cb-page';
const CASEBOOK_PLATE_MAIN = '.mh-nv-btn:not(.tool,.mh-nv-boot-btn,.mh-nv-top>*,.mh-nv-present-tabs>*,.sm,.vol)[data-on],.mh-nv-decide .mh-nv-btn:not(:disabled),.mh-nve-btn:not([data-sub],[data-lite]),.mh-nvm-btn[data-main],.mh-cb .mhg-plate:not(.thin)';
const CASEBOOK_SMALL = '.mh-nv-btn.sm,.mh-nv-present-tabs .mh-nv-btn,.mh-nve-back,.mh-nvd-back,.mh-nvf-back,.mh-nvm-x,.mh-nvm-help-btn,.mh-nvm-view,.mh-nvm-tab,.mh-nvm-go,.mh-nvm-back,.mh-nvr-tab,.mh-nvd-pager button,.mh-nv-vol-row button:not(.mh-nv-btn)';
const CASEBOOK_TAB = '.mh-nv-btn.tool,.mh-nv-top>.mh-nv-btn';
const CASEBOOK_VOL = '.mh-nv-choice,.mh-nv-btn.vol';
// 1つの指定で、前からある見た目(クラスを重ねた指定)に必ず勝つようにする
const cbk = (sel, tail = '') => { const [now, part] = tail.split('::'); return `:is(${sel})${now}:not(#_)${part ? `::${part}` : ''}`; };
const CASEBOOK_SKIN_CSS = `
:root{--cbk-lea:url('images/ui/casebook/leather.webp') 0 0/64px 64px;--cbk-foil:url('images/ui/casebook/foil.webp');--cbk-wax:url('images/ui/casebook/wax.webp');--cbk-gold:#c79b52;--cbk-mincho:'Hiragino Mincho ProN','Yu Mincho','YuMincho','Noto Serif JP',serif}
@keyframes cbk-press{0%{transform:translateY(-50%) scale(1.6);opacity:.4}60%{transform:translateY(-50%) scale(.93);opacity:1}100%{transform:translateY(-50%) scale(1)}}
@keyframes cbk-ghost{0%,72%{opacity:1}100%{opacity:0}}
:where(${CASEBOOK_PLATE},${CASEBOOK_SMALL},${CASEBOOK_TAB},${CASEBOOK_VOL}){position:relative}
/* ---- 板 ---- */
${cbk(CASEBOOK_PLATE)}{isolation:isolate;border:0;border-radius:3px 6px 6px 3px;margin-bottom:4px;color:#eadfc6;text-shadow:0 1px 1px #000,0 0 3px #0008;font-family:var(--cbk-mincho);letter-spacing:.06em;
  background:linear-gradient(90deg,#0008 0,#0002 7px,#0009 9px,#fff1 11px,#0000 16px),var(--cbk-lea),#2a1916;
  box-shadow:inset 0 1px 0 #ffffff24,inset 0 -1px 0 #0009,0 1px 0 #0b0504,0 2px 0 #b8a27a,0 3px 0 #75623f,0 4px 0 #a8926a,0 5px 0 #140807,0 8px 10px #0008;transition:transform .07s,box-shadow .07s}
${cbk(CASEBOOK_PLATE, '::before')}{content:'';position:absolute;z-index:-1;inset:3px 3px 3px 12px;width:auto;height:auto;background:none;border:17px solid transparent;border-radius:0;border-image:var(--cbk-foil) 56 / 17px stretch;opacity:.42;pointer-events:none}
${cbk(CASEBOOK_PLATE, ':not(:disabled):active')}{transform:translateY(4px);box-shadow:inset 0 1px 0 #ffffff14,inset 0 2px 6px #000a,0 1px 0 #75623f,0 2px 3px #000c}
${cbk(CASEBOOK_PLATE_MAIN)}{color:#fbe8b8;font-weight:900;background:linear-gradient(90deg,#0008 0,#0002 7px,#0009 9px,#fff2 11px,#0000 16px),var(--cbk-lea),#741a1d}
${cbk(CASEBOOK_PLATE_MAIN, '::before')}{opacity:1}
${cbk(CASEBOOK_PLATE, ':disabled')}{opacity:1;color:#9a8e7a;background:var(--cbk-lea),#1a1412;box-shadow:inset 0 2px 6px #000a,0 0 0 1px #0008}
${cbk(CASEBOOK_PLATE, ':disabled::before')}{opacity:.12}
${cbk(CASEBOOK_PLATE, ':focus-visible')},${cbk(`${CASEBOOK_SMALL},${CASEBOOK_TAB},${CASEBOOK_VOL}`, ':focus-visible')}{outline:2px solid #f0d28c;outline-offset:2px}
/* ---- 小さい札(戻る・切り替え・−＋): 箔は細い線1本だけ ---- */
${cbk(CASEBOOK_SMALL)}{isolation:isolate;border:0;border-radius:3px 5px 5px 3px;color:#eadfc6;text-shadow:0 1px 1px #000;font-family:var(--cbk-mincho);background:linear-gradient(90deg,#0009,#0000 6px),var(--cbk-lea),#2a1916;
  box-shadow:inset 0 1px 0 #ffffff24,0 2px 0 #8f7c58,0 3px 0 #120706,0 5px 7px #0008;transition:transform .07s,box-shadow .07s}
${cbk(CASEBOOK_SMALL, '::before')}{content:'';position:absolute;z-index:-1;inset:3px;border:1px solid var(--cbk-gold);border-radius:2px;opacity:.4;pointer-events:none}
${cbk(CASEBOOK_SMALL, ':is([data-on],[aria-expanded="true"],[aria-selected="true"])::before')},.mh-nvm-go:not(#_)::before{opacity:1;border-color:#e0b766}
${cbk(CASEBOOK_SMALL, ':disabled::before')}{opacity:.12}
${cbk(CASEBOOK_SMALL, ':not(:disabled):active')}{transform:translateY(2px);box-shadow:inset 0 2px 5px #000a,0 1px 0 #120706}
${cbk(CASEBOOK_SMALL, ':is([data-on],[aria-expanded="true"],[aria-selected="true"])')},.mh-nvm-go:not(#_){color:#fbe8b8;background:linear-gradient(90deg,#0009,#0000 6px),var(--cbk-lea),#80191e;box-shadow:inset 0 1px 0 #ffffff24,0 2px 0 #8f7c58,0 3px 0 #120706,0 5px 7px #0008}
${cbk(CASEBOOK_SMALL, ':disabled')}{opacity:1;color:#8d816d;background:var(--cbk-lea),#1a1412;box-shadow:inset 0 0 0 1px #0008,inset 0 2px 5px #000a}
.mh-nv-vol-row button:not(.mh-nv-btn):not(#_){border-radius:4px;font-family:inherit;font-size:16px}
/* ---- 上の道具: 革の帯から下がる見出し ---- */
.mh-nv-top::before{content:'';position:absolute;left:-10px;right:-10px;top:-6px;height:6px;background:var(--cbk-lea),#170c0a;box-shadow:0 1px 0 #c79b5288,0 3px 5px #000a;pointer-events:none}
${cbk(CASEBOOK_TAB)}{border-radius:0 0 7px 7px;color:#e6d9bd;text-shadow:0 1px 1px #000;background:linear-gradient(#000a,#0000 9px),var(--cbk-lea),#231512;box-shadow:inset 0 -1px 0 #0009,inset 1px 0 0 #ffffff14,0 3px 6px #0009;transition:transform .16s cubic-bezier(.2,1.4,.4,1)}
${cbk(CASEBOOK_TAB, '::before')}{content:'';position:absolute;left:4px;right:4px;bottom:3px;height:3px;border-block:1px solid var(--cbk-gold);opacity:.5;pointer-events:none}
${cbk(CASEBOOK_TAB, ':active')}{transform:translateY(3px)}
${cbk(CASEBOOK_TAB, '[data-on]')}{color:#fbe8b8;background:linear-gradient(#0009,#0000 9px),var(--cbk-lea),#80191e;padding-top:10px;padding-bottom:10px;margin-bottom:-14px;align-self:flex-start}
${cbk(CASEBOOK_TAB, '[data-on]::before')}{opacity:1;height:4px}
.mh-nv-btn.tool:has(.cnt){z-index:2}
.mh-nv-top:not([data-xmas-novel-readbar])::before{left:auto;width:120px}
/* 縦320: 押せる幅 44px は保ったまま、革だけを細くして隣との間を見せる */
@media (orientation:portrait) and (max-width:359px){
  .mh-nv-top[data-xmas-novel-readbar]:not(#_){left:2px;right:2px;column-gap:1px}
  .mh-nv-top[data-xmas-novel-readbar]>.mh-nv-btn:not(#_){border-inline:1.5px solid transparent;background-clip:padding-box;padding-inline:0;box-shadow:none}
  .mh-nv-top[data-xmas-novel-readbar]>.mh-nv-btn:not(#_) .lbl,.mh-nv-top[data-xmas-novel-readbar] .mh-nv-menu-lbl:not(#_){letter-spacing:-.09em}
}
/* ---- 選択肢: 横に寝かせた薄い本 ---- */
${cbk(CASEBOOK_VOL)}{isolation:isolate;width:100%;min-height:52px;justify-content:flex-start;text-align:left;padding:10px 46px 10px 38px;border-radius:3px;margin-bottom:4px;color:#eee4cd;text-shadow:0 1px 1px #000;font-family:var(--cbk-mincho);
  background:linear-gradient(90deg,#0000 0 24px,#000a 24px,#0000 34px),linear-gradient(90deg,#0009,#fff2 9px,#0006 24px,#0000 24px),linear-gradient(90deg,#641519 24px,#1d1411 24px);
  box-shadow:inset 0 1px 0 #ffffff17,0 1px 0 #0b0504,0 2px 0 #8f7c58,0 3px 0 #5a4a30,0 4px 0 #120706,0 7px 9px #0008;transition:transform .07s,box-shadow .07s}
${cbk(CASEBOOK_VOL, '::before')}{content:'';position:absolute;left:0;top:0;bottom:0;width:24px;border-radius:3px 0 0 3px;background:linear-gradient(#0000 6px,#d8ac5c 6px 7px,#0000 7px 9px,#d8ac5c 9px 10px,#0000 10px) 0 0/100% 50% no-repeat,linear-gradient(0deg,#0000 6px,#d8ac5c 6px 7px,#0000 7px 9px,#d8ac5c 9px 10px,#0000 10px) 0 100%/100% 50% no-repeat,var(--cbk-lea);pointer-events:none}
${cbk(CASEBOOK_VOL, ':active')}{transform:translateY(3px);box-shadow:inset 0 1px 0 #ffffff10,0 1px 0 #5a4a30,0 2px 3px #000c}
.mh-nv-choice[data-pick]:not(#_){color:#fdeec8;background:linear-gradient(90deg,#0000 0 24px,#000a 24px,#0000 34px),linear-gradient(90deg,#0009,#fff2 9px,#0006 24px,#0000 24px),linear-gradient(90deg,#8a1c21 24px,#33130f 24px);box-shadow:inset 0 0 0 1px #d8ac5c,0 1px 0 #0b0504,0 2px 0 #8f7c58,0 3px 0 #5a4a30,0 4px 0 #120706,0 7px 9px #0008}
/* 封ろうは、選ぶ前から見えない形で置いておく(押してから絵を読むと、0.2 秒の動きに間に合わない) */
.mh-nv-choice:not(#_)::after{content:'';position:absolute;right:3px;top:50%;width:44px;height:44px;opacity:0;transform:translateY(-50%);background:var(--cbk-wax) 50%/contain no-repeat;pointer-events:none}
.mh-nv-choice[data-pick]:not(#_)::after{opacity:1;animation:cbk-press .16s ease-out both}
.mh-nv-choice-hint:not(#_){opacity:1;color:#cdbf9f}
.mh-nv-btn.vol:not(#_){min-height:50px;gap:8px;padding-right:12px;font-size:15px;letter-spacing:.06em}
.mh-nv-btn.vol>.mh-nv-spine{margin-left:auto}
.mh-nv-btn.wide:is([data-xmas-novel-menu-title],[data-xmas-novel-menu-close]):not(#_){padding:0 4px 0 14px;font-size:13px;letter-spacing:0;white-space:nowrap}
@media (max-width:359px){.mh-nv-btn.wide:is([data-xmas-novel-menu-title],[data-xmas-novel-menu-close]):not(#_){padding:0 10px 0 20px}.mh-cbk-two{grid-template-columns:minmax(0,1.22fr) minmax(0,1fr)!important}}
/* 押してすぐ次へ進む選択肢: 進む先の上に、封ろうの押された札だけを一瞬残す(進むのは待たせない) */
.mh-cbk-ghost{position:fixed;z-index:2147483000;pointer-events:none;animation:cbk-ghost .3s linear both}
.mh-cbk-ghost>.mh-nv-choice:not(#_){height:100%;margin:0}
/* 下に続きの選択肢がある印: 本からのぞく栞 */
.mh-nv-panel>.mh-cbk-more:not(#_){position:sticky;z-index:3;bottom:0;flex:none;height:0;margin:0 -14px;display:flex;justify-content:center;align-items:flex-end;pointer-events:none}
.mh-cbk-more::before{content:'';position:absolute;left:0;right:0;bottom:0;height:64px;background:linear-gradient(#0a060500,#0a0605e8 70%)}
.mh-cbk-more>button{position:relative;pointer-events:auto;min-height:44px;margin-bottom:0;padding:0 16px 8px;display:flex;align-items:flex-end;color:#fbe8b8;font-family:var(--cbk-mincho);font-size:13px;font-weight:900;text-shadow:0 1px 1px #000;filter:drop-shadow(0 -2px 3px #0009)}
.mh-cbk-more>button::before{content:'';position:absolute;z-index:-1;inset:12px 0 0;border-radius:6px 6px 0 0;background:var(--cbk-lea),#80191e;box-shadow:inset 0 1px 0 #d8ac5c,inset 0 3px 0 -1px #d8ac5c55}
.mh-cbk-more>button:active{transform:translateY(2px)}
/* ---- 窓と中の欄 ---- */
.mh-nv-panel:not(#_){border-radius:4px;box-shadow:0 0 0 1px #6d0b12,inset 0 0 0 1px #c79b5233,0 -10px 40px #0009}
/* 縦の小さい画面(320×568)で、選択肢が窓より長いと下へ送れず、下の選択肢を押せなかった(横だけ送れた) */
.mh-nv-sheet .mh-nv-panel:not(#_){overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.mh-nv-decide:not(#_){background:#0d0807;border-top-color:#c79b5255}
.mh-nv-sheet .mh-nv-panel .mh-nv-scroll{padding-bottom:4px}
.mh-nv-clue:not(#_){border-radius:3px;background:linear-gradient(90deg,#6415197a 0 5px,#0006 5px,#0000 12px),#1d1411;box-shadow:0 0 0 1px #5a3b2a,0 2px 0 #8f7c5866}
.mh-nv-clue[data-pick]:not(#_){background:linear-gradient(90deg,#8a1c21 0 5px,#0006 5px,#0000 12px),#33130f;box-shadow:0 0 0 1px #d8ac5c,0 2px 0 #8f7c58}
.mh-nv-clue[data-pick] .mh-nv-btn.sm:not(#_){box-shadow:none;color:transparent;text-shadow:none;background:var(--cbk-wax) 50%/42px 42px no-repeat}
.mh-nv-clue[data-pick] .mh-nv-btn.sm:not(#_)::before{content:none}
.mh-nv-person[data-pick]:not(#_){box-shadow:0 0 0 1px #d8ac5c;background:#33130f}
.mh-nv-person[data-pick]:not(#_)::after{content:'';left:auto;right:-4px;top:-4px;width:30px;height:30px;background:var(--cbk-wax) 50%/contain no-repeat}
.mh-nv-vol-row:not(#_){border-radius:3px;background:#1d1411;box-shadow:0 0 0 1px #5a3b2a}
.mh-nv-vol-row [role="slider"]>div:not(#_){background:#0a0605;border-color:#5a3b2a}
.mh-nv-vol-row [role="slider"]>div>div:first-child:not(#_){background:linear-gradient(#c23a3f,#80191e)}
.mh-nv-vol-row [role="slider"]>div>div:last-child:not(#_){background:#f0d28c;border-color:#6b4a22;box-shadow:0 1px 3px #000}
.mh-nv-marks-btn:not(#_),.mh-nv-bm-book:not(#_){border-radius:3px;background:#1a110ed9;box-shadow:0 0 0 1px #5a3b2a}
.mh-nv-marks-btn:active{transform:translateY(1px)}
.mh-nv-bm-slot:not(#_){border-radius:2px;background:#241814;box-shadow:0 0 0 1px #5a3b2a}
.mh-nv-bm-slot[data-on]:not(#_){box-shadow:0 0 0 1px #c79b52aa,0 2px 0 #75623f}
.mh-nv-bm-slot[data-picked]:not(#_){box-shadow:0 0 0 1px #f0d28c,0 2px 0 #75623f;background:#33130f}
.mh-nv-bm-slot:active{transform:translateY(1px)}
.mh-nv-bm-slot .nm:not(#_){color:#a89c86}.mh-nv-bm-slot .st:not(#_){color:#9a8e7a}.mh-nv-bm-slot[data-on] .nm:not(#_){color:#eee4cd}.mh-nv-bm-slot[data-on] .st:not(#_){color:#e0c48c}
/* 表紙の目次: いちばん上だけ赤い革、ほかは紙に刷った目次の行 */
.mh-nv-boot-btn:not(.primary):not(#_){background:none;box-shadow:none;border-bottom:1px solid #c79b5240;border-radius:0;transition:transform .07s,background .07s}
.mh-nv-boot-btn:not(#_) .no{color:var(--cbk-gold)}
.mh-nv-boot-btn:not(.primary):not(:disabled):not(#_):active{transform:translateX(4px);background:linear-gradient(90deg,#80191e99,#80191e00)}
.mh-nv-boot-btn:not(#_):disabled{opacity:1;color:#8d816d}.mh-nv-boot-btn:not(#_):disabled .no{color:#7a6540}
.mh-nv-boot-btn.primary:not(#_){position:relative;isolation:isolate;border:0;border-radius:3px 6px 6px 3px;padding-left:24px;margin-bottom:6px;color:#fbe8b8;text-shadow:0 1px 1px #000;background:linear-gradient(90deg,#0008 0,#0002 7px,#0009 9px,#fff2 11px,#0000 16px),var(--cbk-lea),#741a1d;box-shadow:inset 0 1px 0 #ffffff24,0 1px 0 #0b0504,0 2px 0 #b8a27a,0 3px 0 #75623f,0 4px 0 #a8926a,0 5px 0 #140807,0 8px 10px #0008;transition:transform .07s,box-shadow .07s}
.mh-nv-boot-btn.primary:not(#_)::before{content:'';position:absolute;z-index:-1;inset:3px 3px 3px 12px;border:17px solid transparent;border-image:var(--cbk-foil) 56 / 17px stretch;pointer-events:none}
.mh-nv-boot-btn.primary:not(#_):active{transform:translateY(4px);box-shadow:inset 0 2px 6px #000a,0 1px 0 #75623f,0 2px 3px #000c}
.mh-nv-boot-btn.primary:not(#_) .no{color:#fbe8b8}
/* ---- 分岐図・ほかの探偵たち ---- */
.mh-nvm:not(#_){background:radial-gradient(90% 40% at 50% 0,#3a1b1660,#0000),var(--cbk-lea),#140c0a}
.mh-nvm-chap:not(#_),.mh-nvm-tg:not(#_){border:0;border-radius:3px;background:linear-gradient(90deg,#0000 6px,#0009 6px,#0000 14px),#1f1511;box-shadow:inset 0 1px 0 #ffffff14,0 1px 0 #0b0504,0 2px 0 #8f7c58,0 3px 0 #120706}
.mh-nvm-tg:not(#_){margin-bottom:3px;background:linear-gradient(90deg,#641519 6px,#0009 6px,#0000 14px),#1f1511}
.mh-nvm-tg[data-open]:not(#_),.mh-nvm-chap[data-open]:not(#_){box-shadow:inset 0 0 0 1px #c79b5277,0 2px 0 #8f7c58,0 3px 0 #120706}
.mh-nvm-chap:not(#_)::before{left:0;top:0;bottom:0;width:6px;border-radius:3px 0 0 3px}
.mh-nvm-tg-h:active,.mh-nvm-fold:not(:disabled):active{background:#80191e40}
.mh-nvm-todo:not(#_){border:0;border-radius:3px;background:#2a1c16;box-shadow:inset 0 0 0 1px #5e463299,0 2px 0 #75623f,0 3px 0 #120706}
.mh-nvm-todo:not(#_):active{transform:translateY(2px);box-shadow:inset 0 0 0 1px #5e463299,0 1px 0 #120706}
.mh-nvm-todo:not(#_)::before{border-radius:3px 0 0 3px}
.mh-nvm-todo[data-locked]:not(#_){background:#1a110e;box-shadow:inset 0 0 0 1px #47332a}
.mh-nvm-todo-go:not(#_),.mh-nvm-redo:not(#_){border:0;border-radius:3px;color:#fbe8b8;background:var(--cbk-lea),#5a1619;box-shadow:inset 0 0 0 1px #d8ac5c88,0 2px 0 #120706}
.mh-nvm-redo:not(#_):active{transform:translateY(2px);box-shadow:inset 0 0 0 1px #d8ac5c88}
.mh-nvm-panel:not(#_){border-radius:4px 4px 0 0;border-top:1px solid var(--cbk-gold);background:linear-gradient(#1f1310,#0d0807)}
.mh-nvm-foot:not(#_),.mh-nvm-help:not(#_),.mh-nvm-way li:not(#_),.mh-nvm-lock:not(#_),.mh-nvm-branch:not(#_),.mh-nvm-q:not(#_){border-radius:3px}
.mh-nvm-view em:not(#_),.mh-nvm-left:not(#_){background:#a3161f;box-shadow:none}
.mh-nvm-btn:not(#_){min-height:46px;padding:0 12px 0 20px}
.mh-nvr-row:not(#_){border:0;border-radius:3px;background:#1f1511;box-shadow:inset 0 0 0 1px #47332a,0 2px 0 #75623f99}
.mh-nvr-row[data-top="1"]:not(#_){background:linear-gradient(90deg,#80191e66,#1f1511);box-shadow:inset 0 0 0 1px #d8ac5c99,0 2px 0 #75623f}
.mh-nvr-me:not(#_){border:0!important;border-radius:3px;background:var(--cbk-lea),#4a1417!important;box-shadow:inset 0 0 0 1px #d8ac5c,0 2px 0 #b8a27a,0 4px 0 #120706,0 8px 16px #000b!important}
.mh-nvr-tab:not(#_){min-height:44px}.mh-nve-btn[data-lite]:not(#_){min-height:44px}
.mh-nv-vol-row button:not(.mh-nv-btn):not(#_){height:44px}
.mh-nvr-rule:not(#_){border-radius:3px;background:#1a110ed9}
.mh-nv-vol-row .text-slate-400:not(#_){color:#bfae8d}
.mh-nv-marks-more:not(#_){color:#e39a8c}
@media (max-width:359px){.mh-nvm-tg-n small:not(#_){font-size:12px;letter-spacing:-.07em}.mh-nvm-tg-l:not(#_){font-size:11px;letter-spacing:-.04em}}
/* ---- 事件の一覧と事件のページ ---- */
.mh-cb.mh-screen-shell:not(#_){background:radial-gradient(110% 70% at 50% 10%,#2b1a16,#0f0807);color:#eadfc6}
.mh-cb.mh-screen-shell>.mh-screen-head:not(#_){position:relative;margin-right:-16px;border:0;border-bottom:1px solid var(--cbk-gold);border-radius:0;background:var(--cbk-lea),#3d1214;box-shadow:0 4px 10px #000a}
.mh-cb .mh-screen-head h2:not(#_),.mh-cb-foot b:not(#_){font-family:var(--cbk-mincho);color:#f6e6c0;text-shadow:0 1px 2px #000}
.mh-cb .mh-screen-head>button:not(#_){color:#eadfc6;border-right-color:#c79b5277}
.mh-cb-lead:not(#_),.mh-cb-note:not(#_){color:#eadfc6}
.mh-cb-wood:not(#_){border:0;border-radius:4px 7px 7px 4px;background:linear-gradient(90deg,#0008 0,#0000 8px,#0009 10px,#fff1 12px,#0000 18px),var(--cbk-lea),#4a1417;box-shadow:inset 0 1px 0 #ffffff24,0 1px 0 #0b0504,0 2px 0 #b8a27a,0 3px 0 #75623f,0 4px 0 #b8a27a,0 5px 0 #140807,0 9px 14px #000a}
.mh-cb-case:not(#_){transition:transform .07s,box-shadow .07s}
.mh-cb-case:not(#_):active{transform:translateY(4px);box-shadow:inset 0 1px 0 #ffffff14,0 1px 0 #75623f,0 2px 4px #000c}
.mh-cb-pic:not(#_),.mh-cb-hero .mh-cb-pic:not(#_){left:16px;top:9px;right:9px;border-radius:1px;box-shadow:0 0 0 1px var(--cbk-gold),0 0 0 3px #2a0c0d,0 0 0 4px #c79b5288}
.mh-cb-hero .mh-cb-pic:not(#_){bottom:9px}
.mh-cb-pic:not(#_){background:#1b100e}
.mh-cb-foot:not(#_){left:16px;border:0;background:none}.mh-cb-foot small:not(#_){color:#dccba4}.mh-cb-state:not(#_){color:#f0d28c}
.mh-cb-no:not(#_){border-right:1px solid var(--cbk-gold);border-bottom:1px solid var(--cbk-gold);border-radius:0;background:#1b0c0bee;color:#f0d28c;font-family:var(--cbk-mincho)}
.mh-cb-next:not(#_){border:1px dashed #5a3b2a;border-radius:3px;background:#0003;color:#b3a487}
@media (max-width:700px){.mh-cb-page.big:not(#_) b{font-size:14px;letter-spacing:0}}
.mh-cb-page:not(#_){padding:7px 10px 7px 22px;margin-bottom:0}
.mh-cb-page small:not(#_){color:#d2c5a8;letter-spacing:0}.mh-cb-page i:not(#_){color:#f0cd84}.mh-cb-page:disabled small:not(#_){color:#9a8e7a}
.mh-cb-page:not(.big):not(#_)::before{border:0;border-image:none;inset:4px 0 4px 12px;border-block:1px solid var(--cbk-gold)}
.mh-cb .mh-xmas-paper:not(#_){border:1px solid #5a3b2a;border-radius:3px;background:#1a110e;box-shadow:0 2px 0 #75623f66}
.mh-cb .mh-fl-entry:not(#_){border:0;border-radius:4px 7px 7px 4px;background:var(--cbk-lea),#2a1916;box-shadow:0 0 0 1px #c79b5299,0 2px 0 #b8a27a,0 3px 0 #75623f,0 4px 0 #140807}
.mh-cb .mh-fl-entry-foot:not(#_){background:none}
@media (prefers-reduced-motion:reduce){.mh-nv-choice[data-pick]:not(#_)::after{animation:none}.mh-cbk-ghost{display:none}}
`;
const useCasebookSkin = () => {
  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById('mh-casebook-skin-css')) return;
    const el = document.createElement('style'); el.id = 'mh-casebook-skin-css'; el.textContent = CASEBOOK_SKIN_CSS; document.head.appendChild(el);
  }, []);
};

// 押してすぐ次へ進む選択肢の、封ろうの押された札を 0.3 秒だけ上に残す。次へ進むのは待たせない(押した札の写しなので、当たり判定も無い)
const casebookSealGhost = (btn) => {
  try {
    if (!btn || typeof document === 'undefined' || !document.body) return;
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = btn.getBoundingClientRect(), box = document.createElement('div'), copy = btn.cloneNode(true);
    [copy, ...copy.querySelectorAll('*')].forEach((e) => [...e.attributes].forEach((a) => { if (/^(id|aria-|data-)/.test(a.name)) e.removeAttribute(a.name); }));
    copy.setAttribute('data-pick', ''); copy.tabIndex = -1; copy.style.opacity = '1';
    box.className = 'mh-cbk-ghost'; box.setAttribute('aria-hidden', 'true');
    Object.assign(box.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    box.appendChild(copy);
    // 事件簿の中へ置く(事件簿を開いている間、外側の動きは止めてあるので、外に置くと封ろうが動かない)
    (btn.closest('[data-xmas-novel-host]') || document.body).appendChild(box);
    setTimeout(() => box.remove(), 320);
  } catch (e) { /* 飾りなので、出せなくても進む */ }
};

// 選択肢が窓に入りきらない時に、下に続きがある印(あと何個か)を出す。押すと下へ送る
const CasebookMore = () => {
  const ref = useRef(null);
  const [left, setLeft] = useState(0);
  useEffect(() => {
    const panel = ref.current && ref.current.closest('.mh-nv-panel');
    if (!panel) return undefined;
    const count = () => {
      const end = panel.getBoundingClientRect().bottom - 40;
      const n = panel.scrollHeight - panel.clientHeight - panel.scrollTop < 12 ? 0
        : [...panel.querySelectorAll('[data-xmas-novel-option]')].filter((b) => b.getBoundingClientRect().bottom > end + 24).length;
      setLeft(n);
    };
    count();
    panel.addEventListener('scroll', count, { passive: true });
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(count) : null;
    if (ro) ro.observe(panel);
    return () => { panel.removeEventListener('scroll', count); if (ro) ro.disconnect(); };
  }, []);
  const down = () => { const panel = ref.current.closest('.mh-nv-panel'); panel.scrollBy({ top: panel.clientHeight * 0.6, behavior: 'smooth' }); };
  return (
    <div ref={ref} className="mh-cbk-more" style={left ? undefined : { visibility: 'hidden' }}>
      <button type="button" data-casebook-more={left} tabIndex={left ? 0 : -1} onClick={down} aria-label={`下に選択肢があと${left}つ`}>▼ あと{left}つ</button>
    </div>
  );
};

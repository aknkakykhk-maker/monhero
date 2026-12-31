// 旗の武器の技の場面。大きな旗が後ろに突き立ち、味方全員に金の光の柱が立つ(社長 r1226-668)。絵は、その隊員が持っている旗のもの
//   戻り値 null … 旗の技ではない(今までの場面のまま)
const beatQuestFlagArt = (b, last) => {
  const v = last && last.k === 'heal' && b.members[last.i]?.wield?.by[String(last.id || '').replace(/:2$/, '')];
  return v && v[0] === 'flag' ? v[1].replace(/#.*$/, '') : null;
};
const BeatQuestFlagRaise = ({ src }) => (
  <div className="bqp-flag" aria-hidden="true"><i className="ray" /><i className="ring" /><img src={src} alt="" draggable={false} /></div>
);
const BEAT_QUEST_FLAG_CSS = `
.mhqs .bqp-flag{position:absolute;z-index:0;inset:0;pointer-events:none}
.mhqs .bqp-flag img{position:absolute;left:9cqw;bottom:25cqh;width:min(104cqw,50cqh);aspect-ratio:1;object-fit:contain;transform-origin:11% 92%;animation:bqpFlag 2.3s .2s cubic-bezier(.2,.8,.3,1) both}
@keyframes bqpFlag{0%{transform:translateY(-70%) rotate(-40deg);opacity:0}14%{opacity:1}28%{transform:rotate(-14deg)}34%{transform:translateY(2%) rotate(-14deg) scale(1.03,.95)}42%{transform:rotate(-14deg) skewY(-4deg)}56%{transform:rotate(-17deg) skewY(3deg)}72%{transform:rotate(-12deg) skewY(-3deg)}100%{transform:rotate(-14deg) skewY(1deg);opacity:1}}
.mhqs .bqp-flag .ray{position:absolute;left:50%;top:44cqh;width:200cqw;aspect-ratio:1;margin:-100cqw 0 0 -100cqw;border-radius:50%;background:repeating-conic-gradient(#ffd76b88 0 7deg,#ffd76b00 10deg 17deg,#ffd76b88 20deg);-webkit-mask-image:radial-gradient(#000 12%,#0000 62%);mask-image:radial-gradient(#000 12%,#0000 62%);animation:bqpFlagRay 2s .8s ease-out both}
@keyframes bqpFlagRay{0%{opacity:0;transform:scale(.3) rotate(0)}18%{opacity:1;transform:scale(1) rotate(6deg)}100%{opacity:.55;transform:scale(1.05) rotate(26deg)}}
.mhqs .bqp-flag .ring{position:absolute;left:50%;bottom:20cqh;width:130cqw;height:18cqh;margin-left:-65cqw;border-radius:50%;border:6px solid #ffe59a;opacity:0;animation:bqpFlagRing .8s .82s ease-out both}
@keyframes bqpFlagRing{0%{opacity:1;transform:scale(.1)}100%{opacity:0;transform:scale(1.25)}}
.mhqs.bqp.bqflag .bqp-hurt.heal .hw .painted-hit{background:radial-gradient(50% 84% at 50% 86%,#fff3c4e6,#ffd76b80 45%,#ffd76b00 70%),radial-gradient(50% 13% at 50% 87%,#fff3c4cc,#ffd76b00);left:50%;bottom:-7%;width:96%;height:128%;transform-origin:50% 90%;-webkit-mask-image:linear-gradient(to top,#0000,#000 14%);mask-image:linear-gradient(to top,#0000,#000 14%);animation:bqpFlagPillar 1.3s calc(1.05s + var(--k) * .12s) ease-out both}
.mhqs.bqp.bqflag .bqp-hurt.heal .hw{animation-name:bqpFlagUp}
@keyframes bqpFlagUp{0%{transform:none;filter:none}28%{transform:translateY(-7%) scale(.98,1.04);filter:brightness(1.3) drop-shadow(0 0 9px #ffd76b)}60%{transform:scale(1.03,.97)}100%{transform:none;filter:drop-shadow(0 0 0 #ffd76b00)}}
@keyframes bqpFlagPillar{0%{opacity:0;transform:translateX(-50%) scale(.3,0)}22%{opacity:1;transform:translateX(-50%) scale(1)}100%{opacity:0;transform:translateX(-50%) scale(.75,1.12)}}
.mhqs.bqp.bqflag.mhqs-heal .party .num.wd{margin-top:-16cqh;color:#ffe9a8;-webkit-text-stroke-color:#4a2408;font-size:min(10.5cqw,16cqh,54px)}
@container (orientation:landscape){.mhqs .bqp-flag img{left:calc(50cqw - 44cqh);bottom:12cqh;width:86cqh}.mhqs.bqp.bqflag.mhqs-heal .party .num.wd{left:76%;margin-top:-6cqh}.mhqs .bqp-flag .ray{width:120cqw;margin:-60cqw 0 0 -60cqw}.mhqs .bqp-flag .ring{width:80cqw;margin-left:-40cqw}}
@media(prefers-reduced-motion:reduce){.mhqs .bqp-flag img{animation:none;transform:rotate(-14deg)}.mhqs .bqp-flag .ray{animation:none;opacity:.4}.mhqs .bqp-flag .ring{display:none}}
`;

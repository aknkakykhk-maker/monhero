// 「もらう・達成した」演出の型(見本。ゲームにはまだ入っていない・2026-12-22 オイワイくん)
// 撮る道具 reward-fx-sample.js が、画面の上へ差し込んで使う。素材は全画面の一新の円盤石(--rf-st・stone-base.png・41-game-marks.jsx の印)だけ。
//   small   ふつう   … 石の札が下りる。0.5秒で全部読める・下の画面は押せるまま・ひとりでに消える
//   happy   うれしい … 円盤石が1目盛り回って刻みが灯り、数字が替わる。1.1秒でそろう・1回押せば閉じる・放っておいても消える
//   special 特別     … 大きな円盤石が降りて刻みが一周灯り、主役が立つ。2.4秒でそろう・押せば最後の形へ
// 動かすのは transform と opacity だけ(光は最初から描いておき、濃さだけ変える)。モンスターは1枚の絵のまま動かし、形は変えない。点滅なし
(() => {
  const GOLD = 'linear-gradient(160deg,#fff3c0,#e0ad45 22%,#8a5a18 48%,#f4d27c 62%,#a36f22 82%,#ffe9a8) border-box';
  const stone = (c) => `linear-gradient(180deg,#ffffff38,#fff0 24%,#0000 58%,#00000061) padding-box,var(--rf-st,none) 0 0/300px padding-box,linear-gradient(${c},${c}) padding-box,${GOLD}`;
  const CSS = `
.rwf,.rwf *{box-sizing:border-box}
.rwf{position:fixed;inset:0;z-index:95000;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff6dc;font-weight:900;text-align:center;font-feature-settings:"tnum"}
.rwf i,.rwf b{font-style:normal}
.rwf svg.mh-mark{display:block}
@keyframes rwfDrop{0%{opacity:0;transform:translateY(-34px)}70%{opacity:1;transform:translateY(3px)}100%{opacity:1;transform:none}}
@keyframes rwfSet{0%{opacity:0;transform:scale(1.22)}100%{opacity:1;transform:none}}
@keyframes rwfOn{from{opacity:0}to{opacity:1}}
@keyframes rwfOff{from{opacity:1}to{opacity:0}}
@keyframes rwfLift{to{opacity:0;transform:translateY(-14px)}}
@keyframes rwfGleam{0%{opacity:0;transform:translateX(-130%) skewX(-18deg)}25%{opacity:.6}100%{opacity:0;transform:translateX(330%) skewX(-18deg)}}
@keyframes rwfTurn{0%{transform:rotate(-15deg)}70%{transform:rotate(2deg)}100%{transform:none}}
@keyframes rwfOldNum{to{opacity:0;transform:translateY(-26px)}}
@keyframes rwfNewNum{0%{opacity:0;transform:scale(1.5)}100%{opacity:1;transform:none}}
@keyframes rwfFall{0%{opacity:0;transform:translateY(-120px) scale(1.35)}35%{opacity:1}100%{opacity:1;transform:none}}
@keyframes rwfJolt{0%,100%{transform:none}30%{transform:translateY(5px)}65%{transform:translateY(-2px)}}
@keyframes rwfRing{0%{opacity:.75;transform:scale(.7)}100%{opacity:0;transform:scale(1.5)}}
@keyframes rwfStand{0%{opacity:0;transform:translateY(18px)}100%{opacity:1;transform:none}}
@keyframes rwfChip{0%{opacity:0;transform:rotate(var(--a)) translateY(-118px) rotate(0)}6%{opacity:1;transform:rotate(var(--a)) translateY(-120px) rotate(0)}100%{opacity:0;transform:rotate(var(--a)) translateY(var(--r)) rotate(200deg)}}
@keyframes rwfSlide{0%{opacity:0;transform:translateY(20px)}100%{opacity:1;transform:none}}
/* ふつう */
.rwf.small{pointer-events:none}
.rwf.small.bye .rwf-slab{animation:rwfLift .22s ease-in both}
.rwf-slab{position:relative;overflow:hidden;width:min(358px,calc(100vw - 24px));padding:10px;border:3px solid transparent;border-radius:16px;background:${stone('#3a5a4e')};box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #3b2a12,0 16px 26px #000b;animation:rwfDrop .26s cubic-bezier(.3,.7,.3,1) both;pointer-events:auto}
.rwf-slab h3{margin:0 0 8px;font-size:16px;line-height:1.3;text-shadow:0 -1px 1px #000c,0 1px 0 #ffffff3d}
.rwf-slab::after{content:"";position:absolute;inset:0 auto 0 0;width:34%;background:linear-gradient(90deg,#fff0,#fff3c0aa,#fff0);animation:rwfGleam .5s .3s ease-out both;pointer-events:none}
.rwf-cells{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.rwf-cells.one{grid-template-columns:minmax(0,1fr)}
.rwf-cell{display:flex;min-width:0;min-height:86px;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 2px;border-radius:10px;background:linear-gradient(#0b1512,#16241f);box-shadow:inset 0 2px 4px #000,0 0 0 1px #6f8a7e;animation:rwfSet .16s calc(.14s + var(--i)*.03s) ease-out both}
.rwf-cell b{color:#ffd96a;font-size:16px;line-height:1.2;letter-spacing:-.02em}
.rwf-cell small{color:#e9dfc4;font-size:11px;line-height:1.25;font-weight:700}.rwf-cell small span{white-space:nowrap}
@media(max-width:359px){.rwf-cell b.long{font-size:13px}}
/* 円盤石(うれしい・特別) */
.rwf-veil{position:absolute;inset:0;background:radial-gradient(90% 60% at 50% 42%,#10251fd9,#050b09f2);animation:rwfOn .18s both}
.rwf-disc{position:relative;width:var(--s);height:var(--s)}
.rwf-disc>*{position:absolute;inset:0}
.rwf-disc .face{border-radius:50%;background:url("images/disc-icons/stone-base.png") 50% 50%/112% no-repeat;filter:drop-shadow(0 10px 10px #000c)}
.rwf-disc .glow{inset:-22%;border-radius:50%;background:radial-gradient(closest-side,#ffd25700 58%,#ffc64a8c 70%,#ffb52e00 100%);opacity:0}
.rwf-disc svg.ticks{width:100%;height:100%;overflow:visible}
.rwf-disc svg.ticks .dim path{stroke:#1a1c1b;stroke-width:3.4;stroke-linecap:round;opacity:.75}
.rwf-disc svg.ticks .lit path{stroke:#ffd257;stroke-width:2.8;stroke-linecap:round;animation:rwfOn .12s var(--d) both}
.rwf-well{border-radius:50%;inset:21%!important;background:radial-gradient(circle at 50% 38%,#24423a,#0b1512 78%);box-shadow:inset 0 4px 9px #000,0 0 0 3px #a87a2b,0 0 0 4.5px #0a0d0c}
.rwf-num{display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
.rwf-num small{font-size:16px;color:#e9dfc4;margin-bottom:2px}
.rwf-num b{font-size:72px;letter-spacing:-.04em;background:linear-gradient(#fff6d2 18%,#ffd257 52%,#d58d1e 86%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 #3b2205)}
.rwf-num.old b{background:none;color:#8fa399;filter:none}
.rwf-plate{position:relative;padding:8px 18px;border:3px solid transparent;border-radius:12px;background:${stone('#3a5a4e')};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12;text-shadow:0 -1px 1px #000c}
.rwf-plate.gold{background:${stone('#e2b048')};color:#2f1b02;text-shadow:0 1px 0 #fff6;box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #6b430f}
.rwf.happy>*:not(.rwf-veil){position:relative}
.rwf.happy .rwf-disc{animation:rwfDrop .26s both}
.rwf.happy .face{animation:rwfTurn .42s .32s cubic-bezier(.3,.7,.3,1) both}
.rwf.happy .old{animation:rwfOldNum .2s .34s ease-in both}
.rwf.happy .new{animation:rwfNewNum .22s .52s ease-out both}
.rwf.happy .glow{animation:rwfOn .3s .62s both}
.rwf.happy .ttl{margin-bottom:22px;font-size:20px;animation:rwfSet .2s .06s both}
.rwf.happy .got{margin-top:24px;display:flex;align-items:center;gap:8px;font-size:16px;animation:rwfSlide .2s .8s both}
.rwf.happy .got b{color:#ffd96a;font-size:20px}
.rwf.bye:not(.small){animation:rwfOff .2s both}
/* 特別 */
.rwf.special .rwf-veil{background:radial-gradient(80% 46% at 50% 40%,#2c5145,#08110e 90%),#08110e}
.rwf.special .rwf-veil::after{content:"";position:absolute;inset:0;background:var(--rf-st,none) 0 0/300px;opacity:.7}
.rwf.special>*:not(.rwf-veil){position:relative}
.rwf.special .jolt{animation:rwfJolt .2s .5s both}
.rwf.special .rwf-disc{animation:rwfFall .3s .22s cubic-bezier(.6,0,.9,.6) both}
.rwf.special .ring{border-radius:50%;border:5px solid #cdbf9b;animation:rwfRing .5s .52s ease-out both}
.rwf.special .glow{animation:rwfOn .5s 1.25s both}
.rwf.special .beam{position:absolute;left:50%;top:50%;width:660px;height:660px;margin:-330px;border-radius:50%;background:repeating-conic-gradient(#ffe2a32e 0 7deg,#0000 7deg 22.5deg);-webkit-mask:radial-gradient(closest-side,#000 30%,#0000);mask:radial-gradient(closest-side,#000 30%,#0000);animation:rwfOn .5s 1.3s both}
.rwf.special .mon{inset:auto;left:50%;bottom:7%;width:86%;height:92%;margin-left:-43%;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 8px 6px #000b);animation:rwfStand .34s 1.32s ease-out both}
.rwf.special .chip{inset:auto;left:calc(50% - 5px);top:calc(50% - 7px);width:10px;height:14px;clip-path:polygon(30% 0,100% 22%,78% 100%,0 70%);background:linear-gradient(#fff3c0,#c98a22);animation:rwfChip var(--t) 1.3s cubic-bezier(.1,.7,.4,1) both}
.rwf.special .head{z-index:2;margin-top:10px;min-width:270px;animation:rwfSet .2s 1.62s ease-out both}
.rwf.special .head small{display:block;font-size:13px}
.rwf.special .head b{display:block;font-size:28px;line-height:1.25}
.rwf.special .open{display:flex;align-items:center;gap:12px;width:min(330px,calc(100vw - 40px));margin-top:18px;padding:10px 14px;text-align:left;animation:rwfSlide .24s 1.98s both}
.rwf.special .open small{display:block;font-size:13px;color:#e9dfc4}
.rwf.special .open b{font-size:20px;line-height:1.3;color:var(--dc,#ffd96a)}
.rwf.special button{width:min(330px,calc(100vw - 40px));height:52px;flex:none;margin-top:22px!important;font-size:16px;font-weight:900;animation:rwfOn .2s 2.2s both}
/* 押してとばす: 最後の形へ。動きを減らす設定: 最初から最後の形 */
.rwf.done *,.rwf.done *::after{animation-duration:.01s!important;animation-delay:0s!important}
.rwf.done :is(.chip,.ring),.rwf.done .rwf-slab::after{display:none}
@media(prefers-reduced-motion:reduce){.rwf *,.rwf *::after{animation-duration:.01s!important;animation-delay:0s!important}.rwf :is(.chip,.ring),.rwf-slab::after{display:none}}
@media(orientation:landscape) and (max-height:520px){
.rwf-slab{width:min(640px,calc(100vw - 40px))}.rwf-cells{grid-template-columns:repeat(5,minmax(0,1fr))}.rwf-cell{min-height:74px}
.rwf.happy{display:grid;grid-template-columns:auto auto;grid-template-rows:auto auto;column-gap:36px;justify-content:center;align-content:center}.rwf.happy .rwf-disc{grid-row:1/3}.rwf.happy .ttl{margin:0 0 14px;align-self:end}.rwf.happy .got{margin:0;align-self:start}
.rwf.special{display:grid;grid-template-columns:auto auto;column-gap:36px;justify-content:center;align-content:center}.rwf.special{--h:74vh}.rwf.special .jolt{grid-row:1/4}.rwf.special .head{margin-top:0}}
`;
  const mark = (id, size) => { const m = GAME_MARKS[id]; return m ? `<svg class="mh-mark" width="${size}" height="${size}" viewBox="0 0 24 24" style="color:${m[1]}" aria-hidden="true">${m[2]}</svg>` : ''; };
  const ticks = (n, start, step, was = 0) => { const p = (cls) => `<g class="${cls}">${Array.from({ length: 24 }, (_, i) => (cls === 'lit' && i >= n ? '' : `<path d="M50 ${i % 3 ? 11 : 9.5}V${i % 3 ? 15 : 17}" transform="rotate(${i * 15} 50 50)" style="--d:${(i < was ? 0.1 : start + (i - was) * step).toFixed(3)}s"/>`)).join('')}</g>`; return `<svg class="ticks" viewBox="0 0 100 100" aria-hidden="true">${p('dim')}${p('lit')}</svg>`; };
  const MARK_OF = [[/ダイヤ/, 'gem'], [/プシュケー/, 'shine'], [/セッション/, 'mic'], [/チケット|券/, 'ticket'], [/ビートP/, 'note'], [/染色/, 'water'], [/たね/, 'grow']];
  const show = (cls, html) => {
    if (!document.getElementById('rwf-css')) { const t = document.createElement('style'); t.id = 'rwf-css'; t.textContent = CSS; document.head.appendChild(t); }
    const el = document.createElement('div'); el.className = `rwf ${cls}`; el.innerHTML = html; document.body.appendChild(el);
    const bye = () => { if (el.classList.contains('bye')) return; el.classList.add('bye'); setTimeout(() => el.remove(), 240); };
    return { el, bye };
  };
  window.RewardFx = {
    small({ title, rows }) {
      const cut = rows.length > 9 ? [...rows.slice(0, 8), { name: `ほか${rows.length - 8}種`, amount: '' }] : rows;
      const { el, bye } = show('small', `<div class="rwf-slab" role="status"><h3>${title}</h3><div class="rwf-cells${cut.length === 1 ? ' one' : ''}">${cut.map((r, i) => `<div class="rwf-cell" style="--i:${i}">${mark((MARK_OF.find(([re]) => re.test(r.name)) || [0, 'gift'])[1], 30)}<b${String(r.amount).length > 9 ? ' class="long"' : ''}>${r.amount}</b><small>${r.name.replace(/^(スキップ)(チケット.*)$/, '<span>$1</span><wbr><span>$2</span>')}</small></div>`).join('')}</div></div>`);
      el.firstChild.onclick = bye; setTimeout(bye, 1500 + cut.length * 110);
    },
    happy({ label, from, to, got }) {
      const { el, bye } = show('happy', `<div class="rwf-veil"></div><div class="ttl">${label}が上がった！</div><div class="rwf-disc" style="--s:min(290px,62vh)"><div class="glow"></div><div class="face"></div><div class="tk">${ticks((to % 24) || 24, 0.6, 0.05, ((to % 24) || 24) - Math.min(to - from, (to % 24) || 24))}</div><div class="rwf-well"></div><div class="rwf-num old"><small>Lv.</small><b>${from}</b></div><div class="rwf-num new"><small>Lv.</small><b>${to}</b></div></div><div class="rwf-plate got">${got}</div>`);
      el.onclick = bye; setTimeout(bye, 3000);
    },
    special({ small, big, art, open, openSub, color }) {
      const chips = Array.from({ length: 16 }, (_, i) => `<i class="chip" style="--a:${i * 22.5 + (i % 3) * 5}deg;--r:-${190 + (i * 37) % 90}px;--t:${(0.55 + (i % 4) * 0.08).toFixed(2)}s"></i>`).join('');
      const { el, bye } = show('special', `<div class="rwf-veil"></div><div class="jolt"><div class="beam"></div><div class="rwf-disc" style="--s:min(320px,var(--h,42vh))"><div class="ring"></div><div class="glow"></div><div class="face"></div><div class="tk">${ticks(24, 0.56, 0.028)}</div>${chips}<img class="mon" src="${art}" alt=""></div></div><div class="rwf-plate gold head"><small>${small}</small><b>${big}</b></div><div class="rwf-plate open" style="--dc:${color}">${mark('crown', 34)}<span><small>${openSub}</small><b>${open}</b></span></div><button type="button" class="mhg-plate">つぎへ ▶</button>`);
      el.onclick = () => el.classList.add('done'); el.querySelector('button').onclick = (e) => { e.stopPropagation(); bye(); };
    },
  };
})();

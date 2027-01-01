// ビートクエストの全身の姿を、画面の中で測る(beat-quest-outfit-shots.js --center が使う・見る決まりは 39-beat-quest-body-place.jsx)
//   core … 体の芯の横の位置 / place … 置き場(名前の列・枠・輪)の真ん中 / S … 体の大きさ / cut … 枠か画面の端で切れた画素 / over … となりの姿と重なった画素
'use strict';
// 絵が出て、体の絵の動き(跳ねる・出てくる)が止まるのを待ってから測る。時計では待たない(遅い検査機で、絵の出る前の空の枠を測って「芯が -11.4px ずれている」と赤になった・2027-01-02)
//   brief 場面が自分で次へ進む所(レベルアップ)。まわりの動きが終わるのは待たず、姿の場所が止まった時に測る
//   want 装備を着けて出るはずの数 / bare 装備なし / seek お話の動きを止めて見る時刻(ms・無ければ動きの終わりまで待つ)
const shown = async ({ sel, want, bare, seek, brief }) => {
  const list = () => [...document.querySelectorAll(sel)], real = (x) => x.complete && x.naturalWidth > 1 && /^blob:/.test(x.src), frame = () => new Promise((ok) => requestAnimationFrame(ok));
  const say = () => { const l = list(); return l.length ? `姿 ${l.length}体のうち、絵が出た ${l.filter(real).length}体・装備を着けた ${l.filter((x) => x.hasAttribute('data-wield')).length}体` : '画面に姿の枠が出ていない'; };
  const stop = await window.__waitFor(() => { const l = list(); return l.length >= Math.max(1, want) && l.every(real) && (bare || l.filter((x) => x.hasAttribute('data-wield')).length >= want); }); if (stop) return `${say()}。${stop}`;
  if (seek) { for (const a of document.getAnimations({ subtree: true })) if (a.effect && a.effect.target && a.effect.target.closest('#outfit-shot')) { a.pause(); a.currentTime = seek; } await frame(); await frame(); return ''; }
  const busy = () => document.getAnimations({ subtree: true }).some((a) => a.playState === 'running' && a.effect && a.effect.target && Number.isFinite(a.effect.getComputedTiming().endTime) && list().some((x) => a.effect.target.contains(x))), at = () => list().map((x) => { const r = x.getBoundingClientRect(); return [r.left, r.top, r.width].map((v) => v.toFixed(1)).join(); }).join('|');
  for (let i = 0, same = 0, was = ''; i < 600 && same < 6; i++) { await frame(); const v = at(); same = v && v === was && (brief || !busy()) ? same + 1 : 0; was = v; } // 息づかいのように止まらない動きは、600コマで見切る
  return list().length ? '' : '絵が出た後、測る前に画面から消えた';
};
const inPage = async(sel,placeSel)=>{
 const corOf=(sp,after)=>{const m=ALL_PLAYER_MONSTERS[sp];if(!m)return .5;const u=after&&m.formAfterImgUrl?m.formAfterImgUrl:m.imgUrl,f=u.split('?')[0].replace(/^images\//,''),b=ART_CONTENT_BOXES[f]||[0,0,1,1,1],d=monsterArtScaleOf(sp,u,'object-contain',null)||{scale:1,tx:0},iw=Math.min(1,b[4]);return .5+d.tx+((ART_BODY_AXIS[f]??.5)-.5)*iw*d.scale};
 const spOf=(el)=>{const k=Object.keys(el).find(k=>k.startsWith('__reactFiber'));let f=el[k];for(let i=0;f&&i<12;i++,f=f.return)if(f.memoizedProps&&f.memoizedProps.m&&f.memoizedProps.m.sp)return f.memoizedProps.m.sp;return ''};
 const VW=innerWidth,VH=innerHeight,imgs=[...document.querySelectorAll(sel)].filter(x=>x.getBoundingClientRect().width>1),out=[],masks=[];
 for(const el of imgs){const r=el.getBoundingClientRect();let flip=1;for(let e=el;e;e=e.parentElement){const t=getComputedStyle(e).transform;if(t&&t!=='none'&&new DOMMatrix(t).a<0)flip*=-1}
  const s=Math.min(r.width,r.height),zoom=s/(Math.min(el.clientWidth,el.clientHeight)||1),/* 絵の置き場。「50% calc(100% - 12px)」の形もある */pos=(v,room)=>{const m=/calc\((-?[\d.]+)% ([-+]) ([\d.]+)px\)/.exec(v);return m?room*m[1]/100+(m[2]==='-'?-1:1)*m[3]*zoom:room*parseFloat(v)/100},[,ox,oy]=/^(calc\([^)]*\)|\S+) (calc\([^)]*\)|\S+)$/.exec(getComputedStyle(el).objectPosition),x0=r.left+pos(ox,r.width-s),y0=r.top+pos(oy,r.height-s),pad=el.hasAttribute('data-wield')?BEAT_QUEST_GRIP_PAD:0,sp=spOf(el),S=s/(1+2*pad);let q=(pad+corOf(sp,el.dataset.form==='after'))/(1+2*pad);if(flip<0)q=1-q;const core=x0+q*s;
  // 切り取る枠
  let c=[0,0,VW,VH];for(let e=el.parentElement;e;e=e.parentElement){const t=getComputedStyle(e);if(/hidden|clip|auto|scroll/.test(t.overflowX)||/hidden|clip|auto|scroll/.test(t.overflowY)){const b=e.getBoundingClientRect();c=[Math.max(c[0],b.left),Math.max(c[1],b.top),Math.min(c[2],b.right),Math.min(c[3],b.bottom)]}}
  const M=200,cv=document.createElement('canvas'),W=VW+2*M,H=VH+2*M;cv.width=W;cv.height=H;const g=cv.getContext('2d',{willReadFrequently:true});g.translate(M,M);if(flip<0){g.translate(x0*2+s,0);g.scale(-1,1)}g.drawImage(el,x0,y0,s,s);const d=g.getImageData(0,0,W,H).data,m=new Uint8Array(W*H);let cut={l:0,r:0,t:0,b:0},L=1e9,R=-1e9,n=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>60){const X=x-M,Y=y-M;m[y*W+x]=1;n++;if(X<L)L=X;if(X>R)R=X;if(X<c[0]-.5)cut.l++;else if(X>=c[2]+.5)cut.r++;else if(Y<c[1]-.5)cut.t++;else if(Y>=c[3]+.5)cut.b++}
  const pl=placeSel&&placeSel!=='self'?el.closest(placeSel):el.parentElement,b=pl.getBoundingClientRect();out.push({sp,blank:!(el.complete&&el.naturalWidth>1)||!n,core:+core.toFixed(1),place:+(b.left+b.width/2).toFixed(1),pw:Math.round(b.width),S:+S.toFixed(1),L:L-core,R:R-core,clip:c.map(Math.round),cut,n,foot:+(y0+s).toFixed(1)});masks.push(m)}
 for(let i=0;i<masks.length;i++){let o=0;for(let j=0;j<masks.length;j++)if(j!==i)for(let k=0;k<masks[i].length;k++)if(masks[i][k]&masks[j][k])o++;out[i].over=o}
 return out};
// 場面ごとの「置き場」
const PLACE = { hub: '.mhbh-mem', status: '.mon', gear: '.bqgb-mon', awake: '.mhqg-hero', perk: '.m', share: '.m', bye: 'span', name: '.pc', attack: 'span', mugen: 'span', lap: '.team>*', lvup: '.art', 'lvup-after': '.art', 'lvup-one': '.art', grow: '.art', battle: '.f', pick: '.pc', result: '.mon', loot: '.m', rush: 'div', story3: '.mon', story1: '.mon', 'story-talk': '.mon', 'story-hop': '.mon' };
// 前後にずらして立つ並び(後ろの体に、手前の体が重なってよい)と、わざと隠れる場面
const DEEP = /^(battle|rush|story-three|story-join|hub)$/, HIDE = /^story-(hide|peek|near)$/;
const LEAN = 0.055; // 切れるよりよい時だけ、寄せてよい幅(体の大きさに対して)
const judge = (name, r) => r.flatMap((q) => { if (q.blank) return [`${q.sp} 絵が出ていない(空の枠)`]; const off = Math.abs(q.core - q.place), out = []; if (off > Math.max(2.5, q.S * LEAN)) out.push(`${q.sp} 体の芯が ${(q.core - q.place).toFixed(1)}px ずれている`); if (!HIDE.test(name) && name !== 'battle' && q.cut.l + q.cut.r > 12) out.push(`${q.sp} 端で切れている(左${q.cut.l}・右${q.cut.r}画素)`); if (!DEEP.test(name) && !HIDE.test(name) && q.over > 12) out.push(`${q.sp} となりに重なっている(${q.over}画素)`); if (name === 'hub' && q.over > 400) out.push(`${q.sp} となりに大きく重なっている(${q.over}画素)`); return out; });
const text = (r) => r.map((q) => `${q.sp} ${(q.core - q.place).toFixed(0)}px 大${q.S.toFixed(0)} 切${q.cut.l}/${q.cut.r} 重${q.over}`).join(' | ');
// 置き場の真ん中(水色)と体の芯(赤)に線を引く
const line = (r) => { for (const q of r) for (const [x, c] of [[q.place, '#00e5ff'], [q.core, '#ff1744']]) { const d = document.createElement('i'); d.style.cssText = `position:fixed;z-index:99999;left:${x - 1}px;top:${q.foot - q.S * 1.05}px;width:2px;height:${q.S * 1.05 + (c === '#00e5ff' ? 40 : 10)}px;background:${c}`; document.body.append(d); setTimeout(() => d.remove(), 900); } };
module.exports = { shown, inPage, PLACE, judge, text, line };

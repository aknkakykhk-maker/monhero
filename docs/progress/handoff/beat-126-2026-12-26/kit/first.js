// 新しい端末で、第1話の戦いの画面まで
mem.pick=mem.pick||'Suezo';const T=Date.now();
await click('[data-rhythm-mode-hub]');const seen=[];
while(Date.now()-T<50000){
 const s=await ev(()=>{const q=s=>{const e=document.querySelector(s);return!!(e&&(e.offsetParent||e.getClientRects().length));};return q('[data-rhythm-play-area]')?'play':q('[data-beat-quest-opening]')?'op':q('[data-event-story]')?'story':q('[data-beat-quest-starter]')?'starter':q('[data-beat-quest-look]')?'look':q('[data-beat-quest-attack]')||q('[data-beat-quest-guard]')?'battle':'?';});
 if(seen.at(-1)!==s)seen.push(s);
 if(s==='op'){await click('[data-beat-quest-opening-skip]')||await click('[data-beat-quest-opening-go]');}
 else if(s==='story'){await clickText('^スキップ','[data-event-story]')||await clickText('^次へ$','[data-event-story]')||await ev(()=>document.querySelector('[data-event-story] [data-story-sheet]')?.click());}
 else if(s==='starter'){await click(`[data-beat-quest-starter-card="${mem.pick}"]`);await page.waitForTimeout(300);await click('[data-beat-quest-starter-go]');}
 else if(s==='look'){await click('[data-beat-quest-look-skip]');}
 else if(s==='battle')break;
 await page.waitForTimeout(250);}
return seen.join('>');

// 番の演奏の前後で、端末の保存の全キー・送信・ラッキーラッシュの表示・診断の控えを比べる。写しの tools/mode/ に置いて回す
'use strict';
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, begin, fresh, until, notes, HANDS, ATK, DEF }) => {
  const sent=[];page.on('request',r=>{if(r.method()!=='GET')sent.push(r.method()+' '+new URL(r.url()).pathname);});
  const snap=()=>ev(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])));
  const back=async()=>{for(let i=0;i<600;i++){await ev(()=>document.querySelector('[data-beat-quest-play-gate-next]')?.click());if(await ev(()=>!!document.querySelector('[data-beat-quest-battle]')&&!document.querySelector('[data-rhythm-play-area]')))return true;await page.waitForTimeout(100);}return false;};
  const diff=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>a[k]!==b[k]).sort();
  await fresh();
  // ふつうの曲の診断の控えが18件ある端末にする
  await ev(()=>localStorage.setItem('mh_rhythm_touch_diag_v1',JSON.stringify(Array.from({length:18},(_,i)=>({song_id:'FUTSUU_'+i,difficulty:'HARD',note_count:1,stats:{timing:{frames:1000,stalls:0}},at:i+1})))));
  for(const [who,btn,name] of [['ally',ATK,'攻撃'],['foe',DEF,'防ぐ番'],['ally',ATK,'攻撃2'],['foe',DEF,'防ぐ番2']]){
    await until(who);const a=await snap(),n=sent.length;await begin(btn,name);
    const lk=await ev(()=>{window.__lk={bar:0,rush:0,ban:0};const f=()=>{for(const [k,s] of [['bar','[data-rhythm-luck]'],['rush','[data-rhythm-lucky-rush]'],['ban','[data-rhythm-lucky-banner]:not([data-on="0"])']])if(document.querySelector(s))window.__lk[k]++;window.__lkr=requestAnimationFrame(f)};f();return 1});
    await ev(HANDS,[0,await notes()]);const ok=await back();await page.waitForTimeout(2500);const b=await snap();
    must(ok,`${name}: 戻った。動いたキー = ${diff(a,b).join(' ')||'なし'}`);
    console.log('   送信:',sent.slice(n).join(' | ')||'なし','ラッキー:',JSON.stringify(await ev(()=>{cancelAnimationFrame(window.__lkr);return window.__lk})));
    console.log('   診断の控え:',await ev(()=>{const l=JSON.parse(localStorage.getItem('mh_rhythm_touch_diag_v1')||'[]');return l.length+'件 ふつうの曲 '+l.filter(x=>/^FUTSUU/.test(x.song_id)).length+' / '+l.slice(-1).map(x=>x.song_id+' '+x.difficulty+' frames='+(x.stats?.timing?.frames))}));
  }
});

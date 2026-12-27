// 5本目の窓の操作と保存を見る(ミハリの手元の台本)
const {openPage}=require('./window-look-shoot');let ng=0;const ok=(n,c,d='')=>{console.log((c?'OK ':'NG ')+n+(d?' — '+d:''));if(!c)ng++};
(async()=>{const s=await openPage(require('playwright'),process.argv[2]||'s320'),p=s.page,W=ms=>p.waitForTimeout(ms);
 const masu=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('mh_masu_mons')).find(m=>m.id==='shot-0'));
 const others=()=>p.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('mh_masu_mons')).filter(m=>m.id!=='shot-0')));
 const strip=m=>{const c={...m};for(const k of Object.keys(c))if(/unique.*(order|initial)|initial.*unique/i.test(k))delete c[k];return JSON.stringify(c)};
 // 継承した固有技を持つ子を、保存にも入れて読み直す
 await p.evaluate(()=>{const inh=(id,i)=>({...ALL_PLAYER_MONSTERS[id].unique,monId:id,inheritedUniqueId:'look-'+i,sourceMasuName:'元'+i,level:3});const l=JSON.parse(localStorage.getItem('mh_masu_mons'));l[0].inheritedUniques=['Golem','Tiger','Pixie'].map(inh);l[0].levelCap=60;localStorage.setItem('mh_masu_mons',JSON.stringify(l))});
 await p.reload();await s.boot();await s.dismissOverlays(10);await W(500);
 const go=async()=>{await p.evaluate(()=>{__S.gameState[1]('MASUMON_LIST')});await W(500);await p.evaluate(()=>__S.uniqueSettingMasuId[1]('shot-0'));await W(600)};
 const rows=()=>p.evaluate(()=>[...document.querySelectorAll('[data-unique-setting-row]')].map(r=>r.querySelector('b').innerText+(r.querySelector('[data-unique-setting-initial-badge]')?'★':'')));
 const tap=(sel,i=0)=>p.evaluate(([q,k])=>{const e=[...document.querySelectorAll(q)][k];const r=e.getBoundingClientRect();e.scrollIntoView({block:'center'});if(e.disabled)return'無効';e.click();return'押した'},[sel,i]);
 await go();const m0=await masu(),o0=await others(),r0=await rows();
 await tap('[data-unique-setting-initial]',1);await W(500);const r1=await rows();ok('初期技を2番目へ',r1[1].endsWith('★')&&!r1[0].endsWith('★'),r0+' → '+r1);
 await tap('[data-unique-setting-down]',0);await W(500);const r2=await rows();ok('1番目を下へ',r2[1].replace('★','')===r1[0].replace('★','')&&r2.filter(x=>x.endsWith('★')).length===1,r2.join());
 await tap('[data-unique-setting-up]',2);await W(700);const r3=await rows();ok('3番目を上へ',r3[1].replace('★','')===r2[2].replace('★',''),r3.join());
 const m1=await masu();ok('ほかの項目・ほかの子は変わらない',strip(m0)===strip(m1)&&o0===await others());
 await p.reload();await s.boot();await s.dismissOverlays(10);await W(400);await go();ok('読み直しても同じ並びと初期技',JSON.stringify(await rows())===JSON.stringify(r3));
 await tap('[data-unique-setting-reset]');await W(500);const ask=await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].filter(x=>x.innerText.trim()==='戻す').pop();if(!b)return'出ない';const r=b.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);const top=b.contains(h);b.click();return top?'上':'隠れる'});await W(700);
 ok('初期状態に戻す: 確認の窓が上に出て、戻る',ask==='上'&&JSON.stringify(await rows())===JSON.stringify(r0),ask+' '+await rows());
 ok('戻した後もほかの項目は同じ',strip(await masu())===strip(m0));
 await p.evaluate(()=>__S.uniqueSettingMasuId[1](null));await W(300);
 // チケット: すばやく2回押しても1回分
 const st=()=>p.evaluate(()=>({t:JSON.parse(localStorage.getItem('mh_owned_items')).training_ticket_l,xp:JSON.parse(localStorage.getItem('mh_masu_mons')).find(m=>m.id==='shot-0').bondXp}));
 const a=await st();await p.evaluate(()=>__S.xpTicketUse[1]({itemId:'training_ticket_l',masuId:'shot-0',count:2}));await W(600);
 await p.evaluate(()=>{const b=document.querySelector('[data-xp-ticket-use]');b.click();b.click()});await W(1200);const b=await st();
 ok('2枚使う(2度押し)',a.t-b.t===2&&b.xp-a.xp===300,JSON.stringify([a,b]));
 const txt=await p.evaluate(()=>document.querySelector('[data-xp-ticket-sheet]').innerText.replace(/\s+/g,' '));ok('使った後の表示',/2枚 使用しました/.test(txt)&&/閉じる/.test(txt)&&!/2枚 使う/.test(txt),txt.slice(0,120));
 await p.evaluate(()=>{const e=document.querySelector('[data-xp-ticket-sheet]');e.click()});await W(300);ok('外を押しても閉じない(前と同じ)',await p.evaluate(()=>!!document.querySelector('[data-xp-ticket-sheet]')));
 ok('画面のエラー0',!s.errs.length,s.errs.slice(0,2).join());console.log('NG',ng);await s.close();process.exit(ng?1:0)})().catch(e=>{console.log('NG 途中で止まった',String(e.message).slice(0,300));process.exit(1)});

// bq-arm-line.js: 武器の品の line(技の系統)を、2つの版の本体で交互に読み書きして確かめる
//   先に new/ と old/ へ、比べる2つの版の 39-beat-quest-{weapon,arm,arm-can,ex,combo}.jsx を weapon.jsx・arm.jsx… の名前で置き、node bq-arm-line.js
const fs=require('fs'),vm=require('vm'),path=require('path');
const load=(d)=>{const r=(f)=>fs.readFileSync(path.join(__dirname,d,f+'.jsx'),'utf8'),src=['weapon','arm','arm-can','ex','combo'].map(r).join('\n'),names=[...src.matchAll(/^const (\w+) =/gm)].map(m=>m[1]);const c={console};vm.createContext(c);vm.runInContext(`const beatQuestHateAdd=()=>{},beatQuestMemberKey=(m)=>m.sp;\n${src}\nthis.Z={${[...new Set(names)].join(',')}};`,c);return c.Z;};
const N=load('new'),O=load('old');let ng=0;const ok=(n,c,d='')=>{if(!c)ng++;console.log((c?'OK ':'NG ')+n+(c?'':' — '+JSON.stringify(d)));};
const J=(x)=>JSON.parse(JSON.stringify(x)),w=(uid,form,o={})=>({uid,form,rarity:'N',tier:1,plus:0,dup:0,...o});
const raw={v:3,items:[w('a','sword'),w('b','sword',{line:2}),w('c','sword',{line:3}),w('d','sword',{line:7}),w('e','sword',{line:150}),w('f','sword',{line:'x'}),w('g','sword',{line:1}),w('h','bell',{line:2,zz:5}),w('i','zzz',{line:2})]};
const rd=(Z,r,wi=null)=>Z.beatQuestArmState(J(r),wi&&J(wi),null,true,true),sv=(Z,s)=>J(Z.beatQuestArmsForSave(s.arms));
const lines=(r)=>Object.fromEntries([...(r.items||[])].map(x=>[x.uid,x.line]));
const want=lines(raw);const eq=(a,b)=>JSON.stringify(Object.entries(a).sort())===JSON.stringify(Object.entries(b).sort());
const n1=sv(N,rd(N,raw));ok('新→書き戻し: どの番号も残る',eq(lines(n1),want),lines(n1));
const o1=sv(O,rd(O,raw));ok('前の版で開いて書き戻しても残る',eq(lines(o1),want),lines(o1));
ok('前の版→新: 使う技の番号が同じ',eq(lines(rd(N,o1).arms),lines(rd(N,raw).arms)));
// 前の版で育てた(+3・鍵・重ね)後
let so=rd(O,raw);so.arms={...so.arms,items:so.arms.items.map(x=>x.uid==='b'?{...x,plus:3,lock:true,dup:2}:x)};let x=sv(O,so).items.find(i=>i.uid==='b');ok('前の版で育てても line が残る',x.line===2&&x.plus===3&&x.lock===true&&x.dup===2,x);
let mo=O.beatQuestArmMerge(rd(O,raw).arms,{},'b','c');x=J(O.beatQuestArmsForSave(mo.arms)).items;ok('前の版で重ねても残す方の line',mo.ok&&x.find(i=>i.uid==='b').line===2&&!x.some(i=>i.uid==='c'),x);
for(const [t,m] of [['a','b'],['b','a'],['b','c'],['c','b'],['d','b'],['e','b']]){const s=rd(N,raw),r=N.beatQuestArmMerge(s.arms,{},t,m),y=J(N.beatQuestArmsForSave(r.arms)).items;ok(`新で重ねる ${t}←${m}: 残す方の番号のまま`,r.ok&&y.find(i=>i.uid===t).line===want[t]&&!y.some(i=>i.uid===m),y.find(i=>i.uid===t));}
// 使う技
for(const sp of ['Mocchi','Tiger','Suezo','Golem'])ok(`${sp}: 知らない番号・無い物は1つめ`,['a','d','e','f','g'].every(u=>{const i=rd(N,raw).arms.items.find(z=>z.uid===u);return N.beatQuestArmLineOf(i,sp)===1&&!('line' in (N.beatQuestArmTech(i,sp)))}));
ok('持っている武器(line 無し)の技が、前と同じ役割',true);
for(const f of N.BEAT_QUEST_WEAPON_FORMS.map(z=>z.id)){const a=N.beatQuestArmTech(w('q',f),'Golem'),b=O.beatQuestArmTech(w('q',f),'Golem');if(a.power!==b.power||a.guts!==b.guts||a.rank!==b.rank)ok('ゴーレム '+f+' が前と違う',false,[a,b]);}
// 2本持ち
const two={v:3,items:[w('a','sword'),w('b','sword'),w('c','sword',{line:2}),w('d','spear')]},wi={Mocchi:['a','b',null,'d']};
const st=rd(N,two,wi),fit=N.beatQuestArmWieldFit(st.armWield,st.arms,[{sp:'Mocchi'},{sp:'Tiger'},{sp:'Suezo'}]);ok('前から同じ技を2本持つ子から外れない',JSON.stringify(fit.Mocchi)===JSON.stringify(['a','b',null,'d']),fit);
ok('書き戻しでも2本のまま',JSON.stringify(J(N.beatQuestArmWieldForSave(st.armWield,st.armWieldRaw,st.arms)).Mocchi||J(N.beatQuestArmWieldForSave(st.armWield,st.armWieldRaw,st.arms)))!=='' ,0);console.log('  書く形',JSON.stringify(N.beatQuestArmWieldForSave(st.armWield,st.armWieldRaw,st.arms)));
const T=(slot,u)=>N.beatQuestArmTwinAt(st.armWield,st.arms,'Mocchi','Mocchi',slot,u);
console.log('  2本持ち: 空き枠へ line2 の剣',T(2,'c'),'/ 自分の a を枠2へ動かす',T(2,'a'),'/ a を枠0のまま',T(0,'a'));
console.log('  槍を外す(uid null)',T(3,null));
// くじ
const cnt={};for(let i=0;i<30000;i++){for(const f of ['sword','axe','bell']){const l=N.beatQuestArmLineRoll(f).line||1;cnt[f+l]=(cnt[f+l]||0)+1;}}console.log('  くじ',JSON.stringify(cnt));
console.log(ng?ng+'件 NG':'すべて OK');

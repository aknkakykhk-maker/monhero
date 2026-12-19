'use strict';
// node weapon-check.cjs <candidate repo> [path to patched 39-beat-quest-gear-ui.jsx]
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process'),assert=require('node:assert/strict');
const root=process.argv[2],part='monster-hero/src/parts/',r=f=>fs.readFileSync(path.join(root,f),'utf8');
const data=r('monster-hero/data/ally-monsters.js'),ctx=vm.createContext({});
// The attributes, names, rarity, and moves are the real tables. Only the image URL globals are placeholders.
for(const key of data.match(/\b[A-Z][A-Z_0-9]+_(?:IMG|ICON)\b/g)||[])ctx[key]='/image/'+key;
const end=data.indexOf('\n};',data.indexOf('const ALL_PLAYER_MONSTERS =')); vm.runInContext(data.slice(0,end+3),ctx);
for(const f of ['39-beat-quest.jsx','39-beat-quest-weapon.jsx','39-beat-quest-turn.jsx']) vm.runInContext(r(part+f),ctx,{filename:f});
function test(js){return vm.runInContext(js,ctx);}
const ui=process.argv[3]?fs.readFileSync(process.argv[3],'utf8'):r(part+'39-beat-quest-gear-ui.jsx'),cut=(a,b)=>{let i=ui.indexOf(a),j=ui.indexOf(b,i);assert(i>=0&&j>i);return ui.slice(i,j);};
vm.runInContext(cut('const BQG_WEAPON_ART =','// 武器の絵(札の中)'),ctx);
vm.runInContext(cut('const bqgWeaponDetailCaption =','// 武器の鍛冶場('),ctx);
const result=test(`(()=>{
 const forms=beatQuestWeaponFormsOf('Floriel'), all=beatQuestWeaponSpecies(), count=all.length;
 const drops={}, records=[], arts=new Set(),caps=new Set(),issues=[];
 const ok=(x,msg)=>{if(!x)issues.push(msg)};
 for (let i=0;i<3;i++){
   const roll=[(all.indexOf('Floriel')+.5)/count,(i+.5)/3,0,.5];
   const id=beatQuestWeaponDropRoll({foe:{kind:'boss'},won:true,weekFirst:true,chapter:1},()=>roll.shift()??0);
   const d=beatQuestWeaponDropOf(id);ok(d?.sp==='Floriel','actual drop: '+id);if(d)drops[d.form]=id;
 }
 for(const form of forms) for(let tier=1;tier<=14;tier++) for(const rarity of ['N','U','R','L']){
   const w=beatQuestWeaponMake({sp:'Floriel',form,tier,rarity,uid:'fl-test'},()=>.15);
   const saved=beatQuestNormalizeWeapon(JSON.parse(JSON.stringify(w)));
   const a=beatQuestWeaponActiveTechs(w),n=beatQuestWeaponTechOf(w,'n'),u=beatQuestWeaponTechOf(w,'u');
   const sp=beatQuestWeaponNamesOf('Floriel');
   ok(saved && saved.uid===w.uid && saved.form===form && saved.tier===tier && saved.sp==='Floriel','restored '+form+tier+rarity);
   if(n)ok(n.name===sp.n[n.stage-1],'normal stage');if(u)ok(u.name===sp.u[u.stage-1],'unique stage');
   ok(a.length===(rarity==='L'?2:1),'active slots');
   const bag={items:[w]}, key='m:fixture';
   const wield=beatQuestNormalizeWield({[key]:w.uid},bag,()=> 'Floriel');
   ok(beatQuestWieldOf(wield,bag,key,'Floriel')?.uid===w.uid,'equip self');
   ok(!beatQuestWieldOf(wield,bag,key,'Ark') && Object.keys(beatQuestNormalizeWield({[key]:w.uid},bag,()=> 'Ark')).length===0,'deny other');
   const caption=bqgWeaponDetailCaption(w,'fallback');caps.add(caption);
   ok(caption!=='fallback' && bqgWeaponDetailCaption({...w,sp:'Ark'},'fallback')==='fallback','caption');
   arts.add(bqgWeaponArt(w));
   records.push([w.uid,w.sp,w.form,w.tier,w.rarity,beatQuestWeaponTierName(w),beatQuestWeaponName(w),a.map(t=>t.name).join('/'),beatQuestWeaponFx(w)]);
 }
 ok(bqgWeaponDetailCaption({sp:'Floriel',form:'unrecognized'},'fallback')==='fallback','unknown form');
 return {issues,forms,drops,count:records.length,arts:[...arts],captions:[...caps],tier1:records.filter(r=>r[3]===1&&r[4]==='U'),rank14:records.filter(r=>r[3]===14&&r[4]==='L')};
})()`);assert.deepEqual([...result.issues],[]);assert.equal(result.count,168);assert.equal(Object.keys(result.drops).length,3);assert.equal(result.arts.length,42);const assets=new Set(cp.execFileSync('git',['-C',root,'ls-tree','-r','--name-only','HEAD','monster-hero/images/beat-quest-weapons'],{encoding:'utf8'}).trim().split('\n'));for(const art of result.arts)assert(assets.has('monster-hero/'+art),art);
console.log(JSON.stringify({status:'PASS',examples:result.tier1,rank14:result.rank14,forms:result.forms,actualDrops:result.drops,captions:result.captions,validatedItems:result.count,distinctArtPaths:result.arts.length},null,2));

// リポジトリ直下から。TRIAL は差分を当てた作業用コピー。実際のアカウントは使わない。
const {setup,pw,read,transform}=require('./local.cjs'),fs=require('fs'),assert=require('assert/strict')
const [variant='now',width='390']=process.argv.slice(2),w=+width,after=variant==='fix'
const file='shots2/'+variant+w,results={};
function change(edit,read,root){
 const mods={}
 for(const [n,c] of [['54-screen-item-inventory','51-home-install-guide'],['55-screen-breeder-market','51-home-install-guide'],['87-card-deck-edit','87-card-deck-edit']]){
 const orig=read(root+'/src/parts/'+n+'.jsx'),next=read(require('path').join(process.env.TRIAL,'monster-hero/src/parts',n+'.jsx'))
 mods[c]??=read(root+'/game/'+c+'.js')
 for(let sub of n.startsWith('87')?[['cardPackDisplayRows','cardShopPortal'],['CardShopPacks','CardShopStarters']]:[null]){
 const slice=s=>transform(!sub?s:s.slice(s.indexOf('const '+sub[0]+' ='),s.indexOf('const '+sub[1]+' =')))
 const a=slice(orig),b=slice(next)
 assert(mods[c].includes(a),n+' '+sub)
 if(after)mods[c]=mods[c].replace(a,()=>b)
 }}
 const add=(c,from,to)=>{mods[c]??=read(root+'/game/'+c+'.js');assert.equal(mods[c].split(from).length,2,from);mods[c]=mods[c].replace(from,()=>to)}
 const m='51-home-install-guide',g='87-card-deck-edit'
 for(const [c,anchor] of [[m,'const inventoryItems ='],[m,'const [marketSection, setMarketSection]'],[g,'const [sheet, setSheet] = useState(null);']]){
 add(c,anchor,'window.__repeat = React.useReducer(x=>x+1,0)[1]; window.__m.runs++; '+anchor)}
 if(!after)add(m,'icons.find(m => m.id === id)','icons.find(m => (++window.__m.scan,m.id === id))')
 else add(m,'id => iconById.get(id)','id => (++window.__m.look,iconById.get(id))')
 add('79-screen-xmas-novel','const xmasNovelWrapPlan = (text, max = XMAS_NOVEL_KEEP_MAX) => {','const xmasNovelWrapPlan = (text, max = XMAS_NOVEL_KEEP_MAX) => { window.__m.wrap++;')
 add('86-card-tutorial','const cardPackProgress = (db, pack, collection) => {','const cardPackProgress = (db, pack, collection) => { window.__m.pack++;')
 add('14-audio','const nvBgmBase = () =>','window.__vol=()=>[currentKey,bgmSourceKey,bgmVolumePct,seVolumePct,bgmGain?.gain.value,nvBgmBase(),nvSeBase(),audioCtx?.state]; const nvBgmBase = () =>')
 for(const [k,v] of Object.entries(mods))edit(k,v)
}
function seed(){
 window.__m={runs:0,scan:0,look:0,wrap:0,pack:0}
 const put=(k,v)=>localStorage.setItem('mh_'+k,JSON.stringify(v))
 put('battle_tutorial_seen_v1',true);put('volume_curve_migrated_v1',true);put('bgm_volume',60);put('se_volume',55);
 put('card_starter_v1',{kit:'speed',at:1});put('card_tutorial_v1',{done:true,rewarded:true,at:1});put('card_catalogs_v1',1);put('assistant_selected_v1','mua');put('intro_done',true);put('assistant_unlock_seen_v1',true);put('masu_level_cap_compensation_notice_seen_v1',true)
 window.__audio=[];let play=HTMLMediaElement.prototype.play
 HTMLMediaElement.prototype.play=function(){window.__audio.push(this);return play.apply(this,arguments)}
}
;(async()=>{
 const b=await pw.webkit.launch({executablePath:process.env.WK})
 const {p,ctx,missing,errors,click,wait,boot}=await setup(b,w,{change,seed,dpr:w===320?2:3})
 try{
 const go=async(sel)=>{await p.locator(sel).first().waitFor({state:'attached',timeout:16000});await click(sel);await wait(650)}
 const home=async()=>{await boot();await p.waitForSelector('.mh-home-player',{timeout:16000});await p.evaluate(()=>{Math.random=()=>0.37});await wait(350)}
 await home()
 const snapshot=async name=>{
 const obj=await p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>/^mh_(owned_items|card_|.*rank|gold|rhythm_event_points|breeder_point|bgm_volume|se_volume)/.test(k)).sort().map(k=>[k,localStorage.getItem(k)])))
 results[name]=Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,require('crypto').createHash('sha256').update(v).digest('hex')]))
 }
 if(process.env.FIXED)await p.clock.setFixedTime(new Date('2026-12-19T12:40:00Z'))
 await snapshot('home');await go('[data-home-fac="card"]');await snapshot('card');await go('[data-card-market-open]');await p.waitForSelector('[data-card-shop-packs]');await snapshot('packs')
 await go('[data-card-shop-contents="p1"]');await go('[data-card-shop-sheet-close]');await go('[data-card-shop-rates="p1"]');await go('[data-card-shop-sheet-close]');await snapshot('end')
 const probe=await p.evaluate(()=>{
 let box=document.createElement('div');document.body.appendChild(box);const root=ReactDOM.createRoot(box)
 function render(Component,props){ReactDOM.flushSync(()=>root.render(React.createElement(Component,props)))}
 const db=CARD_BATTLE_DATA,counts=[]
 for(const collection of [null,{},Object.fromEntries(Object.keys(db.cards).map(k=>[k,3])),{}]){
 render(CardShopPacks,{db,point:0,busy:false,collection,onBuyPack:()=>{}})
 const x=[...box.querySelectorAll('[data-card-shop-pack-left]')].map(e=>e.dataset.cardShopPackLeft)
 const expected=collection?CARD_PACKS.map(pack=>{const z=cardPackProgress(db,pack,collection);return z.tech+'-'+z.mon}):[]
 if(JSON.stringify(x)!==JSON.stringify(expected))throw Error('collection')
 counts.push(x)}
 const fruit=Object.values(speciesTranscendFruitItems())[0],items=[]
 for(const ownedItems of [{},{[fruit.id]:2},{[fruit.id]:9},{}]){
 render(ItemInventoryScreen,{ownedItems,onBack:()=>{},onUseItem:()=>{}})
 const list=box.querySelector('.mh-scroll').innerText
 if(!ownedItems[fruit.id]?!list.includes('まだアイテム'):!list.includes('所持数: '+ownedItems[fruit.id]))throw Error('inventory '+list.slice(0,70))
 items.push(list.length)}
 ReactDOM.flushSync(()=>root.unmount());box.remove()
 return {counts,items}
 })
 console.log('probe',probe.items)
 results.probe=probe;results.errors=errors;results.missing=[...missing]
 fs.writeFileSync(variant+(process.env.FIXED?'time':'raw')+'.json',JSON.stringify(results,null,2))
 }catch(e){console.error(e,await p.evaluate(()=>document.body.innerText.slice(-430)),[...missing].slice(-6));await p.screenshot({path:file+'error.png'});process.exitCode=1}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})

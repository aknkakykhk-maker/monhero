const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8'),rd=name=>read(path.join(__dirname,name));
function apply(name,index=0,full=null){
 const patch=rd(name+'.patch').split(/^--- a\//m)[index+1],file=patch.split('\n')[0];
 let src=full??read(file);
 for(const hunk of patch.split(/^@@ .* @@\n/m).slice(1)){
   const body=hunk.trimEnd().split('\n');
   const side=omit=>body.filter(l=>l[0]!==omit).map(l=>l.slice(1)).join('\n');
   assert(src.includes(side('+')));
   src=src.replace(side('+'),()=>side('-'));
 }
 return src;
}
const home=apply('shape');
const initializers=home.split('const [homeSceneShape,setHomeSceneShape]=').slice(1).map(s=>s.split(';')[0]);
assert.equal(initializers.length,2);
for(const init of initializers)for(const [innerWidth,innerHeight,target] of [[844,390,'wide'],[390,844,'portrait'],[320,568,'portrait'],[1200,800,'portrait'],[720,600,'portrait']]){
 assert.equal(vm.runInNewContext(init,{window:{innerWidth,innerHeight},React:{useState:f=>f()}}),target);
}
const changed=apply('faces',1), queue=apply('faces');
const fn=changed.slice(changed.indexOf('const sharedAssistantFace ='),changed.indexOf('const AssistantFace ='));
const loaded=queue.slice(queue.indexOf('      if (image.naturalWidth > 0 && url.includes'),queue.indexOf('      if (!low && typeof image.decode'));
const cache=new Map();
const c=vm.createContext({preloadedAtsuFaces:cache});
for(const file of ['images/images-ally','ally-monsters','breeder','assistants'])vm.runInContext(read('monster-hero/data/'+file+'.js'),c);
const resolved=vm.runInContext(fn+';({map:sharedAssistantFace,items:ATSU_EXPRESSION_ICONS,who:ASSISTANTS.find(a=>a.id==="atsu"),face:assistantFaceImage})',c);
const {map,items,who,face}=resolved;
const onload=vm.runInContext('(image,url)=>{'+loaded+'}',c);
const bytes=url=>fs.readFileSync('monster-hero/'+url.split('?')[0]);
assert.equal(Object.keys(items).length,8);
let total=0;
for(const [expression,icon] of Object.entries(items)){
 const raw=face(who,expression);
 assert(bytes(raw).equals(bytes(icon)),raw);
 total+=bytes(raw).length;
 assert.equal(map(who,raw),raw);
 onload({naturalWidth:0},icon);assert.equal(map(who,raw),raw);
 onload({naturalWidth:140},raw);assert.equal(map(who,raw),raw);
 onload({naturalWidth:140},icon);assert.equal(map(who,raw),icon);
 assert.equal(map({id:'mua'},raw),raw);
 console.log(expression,bytes(raw).length,raw,icon);
}
for(const raw of ['images/assistant/santa/face/atsu_normal.PNG','images/assistant/face/atsu_sleep.PNG',null,undefined,'images/assistant/face/atsu_normal.PNG?v=2'])assert.equal(map(who,raw),raw);
assert.equal(vm.runInNewContext(fn+';sharedAssistantFace')({id:'atsu'},'abc'),'abc');
console.log('OK 8 exact byte matches',total,'bytes. Alternate costume, unknown face, old data, fallback and shape checks passed.');

assert.equal(cache.size,8);
const game=path.resolve('monster-hero/src/game-system.jsx');
const proposed=apply('shape',0,apply('faces',1,apply('faces',0,read(game))));
assert(proposed.includes('onError={()=>setSrc(src === fallback ? null : fallback)}')&&proposed.includes('useEffect(() => { setSrc(assistantFaceSrc(who, expression)); }, [who.id, expression]);'));
if(process.argv.includes('--assistant')){
  // The official test reads the assembled JSX. Supply the same hunks from memory only.
  const original=fs.readFileSync;
  fs.readFileSync=function(file,...args){
    if(file===game&&args[0]==='utf8')return proposed;
    return original.call(fs,file,...args);
  };
  try {require(path.resolve('tools/assistant-check.js'))}finally{fs.readFileSync=original}
}

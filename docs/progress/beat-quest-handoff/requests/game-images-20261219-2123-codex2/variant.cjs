const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
function variant(text){
  const once=(a,b)=>{assert.equal(text.split(a).length,2,a); text=text.replace(a,()=>b)};
  const shape="  const [homeSceneShape, setHomeSceneShape] = React.useState('portrait');";
  assert.equal(text.split(shape).length,3);
  text=text.replaceAll(shape,"  const [homeSceneShape, setHomeSceneShape] = React.useState(()=>typeof window!=='undefined'&&window.innerHeight<=600&&window.innerWidth>1.2*window.innerHeight?'wide':'portrait');");
  const f=fs.readFileSync(path.join(__dirname,'faces.patch'),'utf8').split('\n').filter(l=>l.startsWith('+')&&!l.startsWith('+++')).map(l=>l.slice(1));
  assert.equal(f.length,18);
  once('const imagePreloadQueue =',f.slice(0,2).join('\n')+'\nconst imagePreloadQueue =');
  once('      if (!low && typeof image.decode',f.slice(2,7).join('\n')+'\n      if (!low && typeof image.decode');
  once('const AssistantFace = ({',f.slice(7,-1).join('\n')+'\nconst AssistantFace = ({');
  once('  }, src ? React.createElement("img", {\n    src: src,\n    alt: who.name,','  }, src ? React.createElement("img", {\n    src: sharedAssistantFace(who, src),\n    alt: who.name,');
  return text;
}
module.exports=variant;

'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const names={chat:'56-assistant-chat',notice:'69-screen-home'};
function apply(src,key){
 function replace(from,to,n=1){
   assert.equal(src.split(from).length-1,n,from);
   src=src.replaceAll(from,()=>to);
 }
 if(key==='chat'){
   const list='Object.values(ALL_PLAYER_MONSTERS).filter(m => m && !m.debugOnly && m.name && (m.imgUrl || m.faceIconUrl)).sort((a, b) => b.name.length - a.name.length)';
   replace("const assistantChatMonsterIds = (text, prevUserText) => {\n  if (typeof ALL_PLAYER_MONSTERS === 'undefined') return [];\n  const mons = "+list+";",
     "const assistantChatMonsterList = () => typeof ALL_PLAYER_MONSTERS === 'undefined' ? [] :\n  "+list+";\nconst assistantChatMonsterIds = (text, prevUserText, mons = assistantChatMonsterList()) => {");
   const anchor="  const lastExpression = (log.slice().reverse().find(m => m.role === 'assistant') || {}).e || 'happy';";
   replace(anchor,anchor+`
  // 同じ履歴なら入力中も絵とノーツを使い直す。直前の質問は先頭から一度だけ追う。
  const decorations = React.useMemo(() => {
    let previous, mons;
    return log.map(m => {
      if (m.role === 'user') {
        previous = m.text;
        return null;
      }
      if (!mons) mons = assistantChatMonsterList();
      return {
        kinds: assistantChatNoteKinds(m.text, previous),
        monsters: assistantChatMonsterIds(m.text, previous, mons),
      };
    });
  }, [log]);`);
   for(const [name,prop] of [['NoteKinds','kinds'],['MonsterIds','monsters']])
    replace("assistantChat"+name+"(m.text, (log.slice(0, i).reverse().find(x => x.role === 'user') || {}).text)","decorations[i]."+prop,2);
 }else if(key==='notice'){
   const anchor='function HomeUpdateGuideBundle(';
   replace(anchor,`// お知らせの固定文では呼び方の参照を省く。名前入りの文は従来の置換を使う。
const homeNoticeSpeakText = (text, name, level, style, id) =>
  typeof text === 'string' && !text.includes('{name}') ? text : assistantSpeakText(text, name, level, style, id);
`+anchor);
   for(const key of ['text','pageText']){
     const args=[key,'breederName','assistantBondLevelNow','assistantCallStyle','selectedAssistantId'];
     const from='assistantSpeakText('+args.join(src.includes('assistantSpeakText('+key+',breederName,')?',':', ')+')';
     replace(from,from.replace('assistantSpeakText','homeNoticeSpeakText'));
   }
 }else assert.fail('unknown patch '+key);
 return src;
}
module.exports=apply;
if(require.main===module){
 for(const [key,name] of Object.entries(names)){
  const f='monster-hero/src/parts/'+name+'.jsx';
  const out=apply(fs.readFileSync(f,'utf8'),key);
  const candidate=path.join(__dirname,key+'.tmp');
  fs.writeFileSync(candidate,out);
  const patch=spawnSync('diff',['-U2','--label','a/'+f,'--label','b/'+f,f,candidate],{encoding:'utf8'});
  fs.unlinkSync(candidate);
  assert.equal(patch.status,1,patch.stderr);
  fs.writeFileSync(path.join(__dirname,key+'.patch'),patch.stdout.replace(/^ $/gm,''));
 }
}

// 9760b26 のリポジトリ直下から試作差分のパスを渡して実行する。
// node path/to/lobby-check.cjs path/to/dungeon.patch path/to/free.patch --checks
// --checks を付けると、末尾にある既存の検査 3 件も実行する。
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(file,'utf8');
function changed(file,patch) {
 const src=read(file),lines=read(patch).split('\n');
 const extract=sign=>lines.filter(x=>x.startsWith(sign)&&!x.startsWith(sign.repeat(3))).map(x=>x.slice(1)).join('\n');
 const old=extract('-'),fresh=extract('+');
 assert.equal(src.split(old).length,2);assert(fresh);
 return src.replace(old,fresh);
}
const dir='monster-hero/src/parts/',dungeon=dir+'39-rhythm-dungeon.jsx',free=dir+'77-screen-rhythm-multi.jsx';
const afterD=changed(dungeon,process.argv[2]),afterF=changed(free,process.argv[3]);
function pools(code,switchMode) {
 const ctx=vm.createContext({ __MH_RHYTHM_CHART_SWITCH:switchMode, localStorage:{getItem:k=>k==='mh_rhythm_hell_preview_proto'?'1':null} });
 vm.runInContext(read('monster-hero/data/rhythm-mode.js'),ctx);
 vm.runInContext(code,ctx);
 vm.runInContext(read(dir+'39-rhythm-dungeon-effects.jsx'),ctx);
 return JSON.parse(vm.runInContext(`(() => {
  const ids=RHYTHM_SONGS.map(s=>s.songId),diffs=[...new Set(RHYTHM_SONGS.flatMap(s=>Object.getOwnPropertyNames(s.difficulties||{})))];
  const start=mhLazyNotesStats().builds;
  const ready=RHYTHM_DUNGEON_COURSE_IDS.map(id=>[id,rhythmDungeonCourseReady(RHYTHM_SONGS,ids,id)]);
  const courseBuilds=mhLazyNotesStats().builds-start;
  const pool=rhythmDungeonPool(RHYTHM_SONGS,ids,diffs);
  const filtered=rhythmDungeonPool(RHYTHM_SONGS,ids,diffs,(s,d)=>d!=='HELL'&&ids.indexOf(s)%2===0);
  const fixtures=[{},{notes:[]},{notes:[{}]},{notes:null},{notes:[],totalNotes:1},{notes:[{}],totalNotes:0}];
  const mock=rhythmDungeonPool(fixtures.map((x,i)=>({songId:'case'+i,difficulties:{HARD:{level:10,...x}}})),fixtures.map((_,i)=>'case'+i),['HARD']);
  return JSON.stringify({courseBuilds,extraBuilds:mhLazyNotesStats().builds-start-courseBuilds,values:{ids,diffs,ready,pool,filtered,mock}});
 })()`,ctx));
}
for (const switchMode of ['after','before']) {
 const before=pools(read(dungeon),switchMode),after=pools(afterD,switchMode);
 assert.deepEqual(after.values,before.values);assert.equal(after.courseBuilds+after.extraBuilds,0);
 const {ids,diffs,ready,pool,filtered,mock}=after.values;
 console.log({switchMode,songs:ids.length,diffs,courses:ready.length,pool:pool.length,filtered:filtered.length,mock:mock.map(x=>x.songId),courseBuilds:[before.courseBuilds,after.courseBuilds],extraBuilds:[before.extraBuilds,after.extraBuilds]});
}
const callback=afterF.split("return RHYTHM_MULTI.watchRooms('free', (rooms) => {")[1].split('});')[0];
let prev=null,changes=0;
const push=vm.runInNewContext('(rooms)=>{'+callback+'}',{setFreeRooms:set=>{const next=set(prev);if(next!==prev)changes++;prev=next}});
for(const [list,count] of [[[],1],[[],1],[[{code:'ABCD',n:1}],2],[[{code:'ABCD',n:2}],3],[[],4],[[],4]]) {
 push(list);assert.equal(changes,count);assert.deepEqual(prev,list);
}
console.log('OK: first, empty, room, change, expiry, empty');

// 既存の検査は読み込むソースだけメモリ上で置き換える。SQL は文字列照合のみ。
if(process.argv.includes('--checks')) {
 const patched=new Map([[path.resolve(dungeon),afterD],[path.resolve(free),afterF]]);
 const memoryFS={
  readFileSync(file,enc) {
   const src=patched.get(path.resolve(file));
   return src && enc==='utf8' ? src : fs.readFileSync(file,enc);
  }
 };
 for(const name of ['rhythm-dungeon-check','rhythm-dungeon-effects-check','rhythm-multi-room-list-check']) {
  const filename=path.resolve('tools/mode',name+'.js');
  let code;
  vm.runInNewContext(read(filename),{
   __dirname:path.dirname(filename),console,require:id=>id==='fs'?memoryFS:require(id),
   process:{exit:n=>{code=n}}
  },{filename});
  assert.equal(code,0,name);
 }
}

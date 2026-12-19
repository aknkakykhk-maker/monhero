// 第90話までをクリアした状態から。元の通しとは別に、武器と装備の空きがある場合の戦利品を数える。
// リポジトリ直下で node flow-extra.cjs <引き継ぎの requests/bq-apply-order-20261219-2117-codex3/flow.cjs>
'use strict';
const fs = require('node:fs');
const file = process.argv[2];
const source = fs.readFileSync(file, 'utf8').split('chapterRun().catch(')[0];
assertSource(source);
function assertSource(text){if(!text.includes("async function chapterRun()")||!text.includes("const checkProgress ="))throw Error("指定の flow.cjs を確認してください");}
const runner = async () => {
  assert(!isolated); assert.equal(q.release, false); assert.equal(q.limit, 1);
  q.all(true);
  const members=q.initial(90);
  log.phases=[];log.skipped=0;
  for(let n=91;n<=120;n++){
    await checkProgress(n-1);await openOnly(Math.ceil(n/10),n);
    const before=state().party.members.map(m=>m.exp);
    const inv=()=>[...state().weapons.items,...state().gear.items];
    const ids=new Set(inv().map(x=>x.uid));
    assert(await q.start(n,2));await watch(n,'start');
    const foes=await series(n);
    q.storyEnd(n,true);await tick();await watch(n,'end');await q.close();
    const exp=state().party.members.map((m,i)=>m.exp-before[i]);
    assert(exp.every(x=>x>0 && x===exp[0]));
    const newItems=inv().filter(x=>!ids.has(x.uid));
    assert.equal(newItems.length,3);
    assert.equal(new Set(inv().map(x=>x.uid)).size, inv().length);
    assert.equal(state().best.best,12345);assert.equal(state().rank.best,67890);
    await reload('第'+n+'話の終幕後',n);
    const p=await checkProgress(n);
    assert.deepEqual(obj(p.started),range(1,n));
    log.episodes.push({n,title:q.episode(n).title,foes,exp,items:newItems.length,total:inv().length});
  }
  assert(!await q.start(121,2));assert(!await q.start(121,2,true));await checkProgress(120);
  assert.equal(log.skipped,0);
  console.log(JSON.stringify({members,episodes:log.episodes,reload:log.reload,phases:log.phases},null,2));
};
new Function('require','process','structuredClone',source+'\n('+runner.toString()+')().catch(e=>{console.error(e);process.exitCode=1;});')(require,{argv:['node',file,'all']},structuredClone);

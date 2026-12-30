#!/usr/bin/env node
// 第0章は3つに分け、第1・6・9話を初めて終えた後の「回想」で見せる(社長 r1223-256)。文と順番は変えない。第1話は1戦目の前を短くし、残りを戦いの間に流す(r1223-252)。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const data = read('monster-hero/data/assistants.js');
const ui = read('monster-hero/src/parts/80-screen-rhythm-quest.jsx');
const app = read('monster-hero/src/parts/60-app.jsx');
const bgm = read('monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx');
const doc = read('docs/progress/beat-quest-story-2026-12-11/ch0-script.md');
const range = (s, from, to) => { const a=s.indexOf(from), b=s.indexOf(to,a+from.length); assert.ok(a>=0&&b>a,from);return s.slice(a,b); };
const scope = { window: { localStorage: { getItem: () => null } } };
vm.createContext(scope);
vm.runInContext([
 range(read('monster-hero/src/parts/25-storage.jsx'), 'const _memStore =', '// 初回プレイのプレビュー'),
 range(data,'const BEAT_QUEST_STORY_PROLOGUE =','// <beat-quest-story-ch1>'),
 range(data,'const BEAT_QUEST_STORY_CH1 =','// </beat-quest-story-ch1>'),
 range(data,'const BEAT_QUEST_STORY_CH2 =','// </beat-quest-story-ch2>'),
 range(data,'const BEAT_QUEST_STORY_BGM =','const EVENT_REPLAYS'),
 range(ui,'const beatQuestStoryNormalize =','// ゲームを2つ開いていても'),
 range(ui,'const beatQuestLiveStoryOf =','// お話を流して、閉じたら'),
 'const beatQuestStoryChapterAt = n => n===1?{base:0,ch:BEAT_QUEST_STORY_CH1}:n===2?{base:10,ch:BEAT_QUEST_STORY_CH2}:null;',
 'const beatQuestStoryEpisode = n => n>0&&n<=10?BEAT_QUEST_STORY_CH1.episodes[n-1]:BEAT_QUEST_STORY_CH2.episodes[n-11];',
 'const beatQuestStoryIdOf = (n,part)=>"dummy";',
].join('\n'),scope);
const check = (js) => vm.runInContext(js,scope);
const plain = (x) => JSON.parse(JSON.stringify(x));
const pro = plain(check('BEAT_QUEST_STORY_PROLOGUE'));
const part = (n) => plain(check(`beatQuestLiveStoryOf("bq_ch1_ep${n}_prologue").script`));
const old = plain(check('beatQuestLiveStoryOf("bq_ch1_ep1_pre").script'));
const table = read('monster-hero/data/breeder.js');
assert.equal(plain(check('beatQuestStoryChapters().map(c=>c.chapter)')).join(','),'1,2','第3章以降は未実装のまま');
assert.deepEqual(part(1), plain(check('BEAT_QUEST_STORY_OPENING_CH0')), '地図の第1話の回想は短い第0章全文');
assert.deepEqual(part(6).slice(1), pro.slice(15,45), '6話は旧回想の全行と同じ');
assert.deepEqual(part(9).slice(1), pro.slice(45,69), '9話は手紙から、もう一回寝るねまでの全行');
assert.equal(part(9).at(-1).t, '……帰ってきたら、あたし、もう一回寝るね');
const parcel=plain(check('beatQuestLiveStoryOf("bq_ch1_ep1_parcel").script'));
assert.equal(parcel.length,4); assert.ok(parcel[0].fxText.includes('小包') && parcel[3].bandArt && old[0].frame==='game' && old[0].fxText.includes('第1話') && old[0].bgm);
assert.ok(!old.some(l=>l.fxText?.includes('小包') || l.bandArt) && !check('beatQuestLiveStoryOf("bq_ch2_ep1_parcel")'));
for (const n of [6, 9]) { const l = part(n); assert.ok(l[0].bandBig && /^第0章/.test(l[0].fxText) && l[0].bg && l[0].bgm, `第${n}話の後の題の札`); }
assert.equal(old.filter(l=>l.fxText?.startsWith('第0章')).length,0);
for (const n of [2, 3, 10]) assert.ok(!check(`beatQuestLiveStoryOf("bq_ch1_ep${n}_prologue")`), `第${n}話の後には無い`);
// 第1話: 1戦目までは短い・間の文とボスの前は始まりに入れない・回想では全部つながる
const L = (w) => plain(check(`beatQuestStoryLines(1,"${w}")`)), mid = L('mid'), boss = L('boss');
// r1226-499〜504: 合否を行数だけの上限で決めず、正本の話者・全文・句読点・順番を比較。
const approved = read('docs/progress/beat-quest-story-2026-12-11/start-approved-1230.md');
const names = { 小さいみゅあ:'bq0_young_mua',もちまる:'bq0_mochimaru',お父さん:'bq0_father',お母さん:'bq0_mother',近所の人:'bq0_neighbor',みゅあ:'mua',王様:'npc_king',タクト:'takt' };
const wordsOf = (title) => approved.split('## '+title+'\n')[1].split('---')[0].split('\n')
  .map(s=>s.trim()).filter(s=>s&&!s.startsWith('(')).map(s=>s.replace(/^★ /,'').replace(/^\([^)]*\)/,''))
  .map(s=>{const m=/^(小さいみゅあ|もちまる|お父さん|お母さん|近所の人|みゅあ|王様|タクト)「(.*)」$/.exec(s);return m?[names[m[1]],m[2]]:['',s];});
const actualWords = (rs) => rs.flatMap(r=>[...(r.fxText?[['',r.fxText]]:[]),...(r.t?[[r.who,r.t]]:[])]);
const opening0=plain(check('BEAT_QUEST_STORY_OPENING_CH0')), ep=plain(check('BEAT_QUEST_STORY_CH1.episodes[0]'));
assert.deepEqual(actualWords(opening0),wordsOf('第0章　朝の鐘が鳴ったら'));
assert.deepEqual([opening0[0].bq0Prelude, opening0[0].bg, opening0[1].bg, opening0[2].bg], [true,'none','bq0_town_morning','bq0_mua_room']);
assert.ok(!opening0.some(l=>l.fxText?.includes('何年も前。みゅあが、まだ小さかった頃')));

assert.deepEqual(actualWords(ep.start.slice(0,ep.start.findIndex(r=>r.stand?.length===1&&r.stand[0]==='mon:Mocchi'))),wordsOf('第1話　旅立ちの朝'));
assert.deepEqual(actualWords(ep.mid.filter(r=>!r.second)),wordsOf('1戦目の後'));
assert.ok(!actualWords(opening0).some(([,t])=>/手紙|タクト|鼻歌|消えない形/.test(t)));
const alternatives = [[1,'……草原、灰色になってる。'],[3,'旅のお方。とうとう、'],[9,'小さい頃は毎朝、']];
for(const [n,prefix] of alternatives){const rs=plain(check('BEAT_QUEST_STORY_CH1.episodes['+(n-1)+']'));const line=Object.values(rs).filter(Array.isArray).flat().find(r=>r.t?.startsWith(prefix));assert.ok(line&&approved.includes('★「'+line.t+'」'),'第'+n+'話の承認台詞と一致');}
assert.equal(L('start').length,26); assert.equal(mid.length,4); // 相棒未選択の比較用。選択後の中庭・2戦目の相手で分かれる行は上で全文を確認
 assert.equal(boss.length, 2); assert.ok(mid[0].bg && mid[0].bgm && boss[0].bg);
assert.ok(!L('start').some(l=>[...mid,...boss].some(x=>x.t&&x.t===l.t))); const bare = (rows) => rows.map(({ bg, bgm, ...l }) => l); // 別に流す分の頭には背景と曲を足すので、その2つだけ外して、行と順番を全部比べる
assert.deepEqual(bare(L('all')), bare([...L('start'), ...mid, ...boss, ...L('end')]));
// 読み返しだけ、ボスの前の後(第3話の大剣は終わりの頭)に、武器を受け取る場面がつながる。遊んでいる時の並びは変わらない
vm.runInContext('var beatQuestArmGiftScript = (no, when, read) => (no === 3 || when === "before" ? [{ gift: when, read }] : []);', scope);
{ const of = (n, w) => plain(check(`beatQuestStoryLines(${n},"${w}")`)), at = (l, k) => l.findIndex((x) => x.gift === k), a1 = of(1, 'all'), a3 = of(3, 'all');
  assert.equal(at(a1, 'before'), a1.length - of(1, 'end').length - 1); assert.equal(a1.at(at(a1, 'before')).read, true); assert.equal(at(a3, 'after'), a3.length - of(3, 'end').length - 1); assert.ok(at(a3, 'before') < at(a3, 'after'));
  assert.equal(a3[at(a3, 'after')].bgm, of(3, 'end')[0].bgm, '終わりの曲は、大剣の場面の頭から'); for (const w of ['start', 'mid', 'boss', 'end']) for (const n of [1, 3]) assert.ok(!of(n, w).some((x) => x.gift)); }
vm.runInContext('beatQuestArmGiftScript = undefined;', scope);
assert.equal(plain(check('beatQuestLiveStoryOf("bq_ch1_ep1_mid").script')).length, 4);
assert.equal(plain(check('beatQuestLiveStoryOf("bq_ch1_ep2_plaza").script')).length, 5); assert.ok(!check('beatQuestLiveStoryOf("bq_ch1_ep3_plaza")'));
assert.ok(!check('beatQuestLiveStoryOf("bq_ch2_ep1_prologue")'));
assert.ok(!check('beatQuestStoryLines(1,"start").some(l=>l.fxText?.startsWith("第0章"))'),'回想と通常の話は第0章なし');
for(const r of pro){
 if(r.t) assert.ok(doc.includes(r.t),r.t);
 if(r.fxText) assert.ok(doc.includes(r.fxText),r.fxText);
 if(r.bg?.startsWith('bq0_')) assert.ok(table.includes(`images/story-bg/${r.bg}.jpg`),r.bg);
 if(r.bgm&&r.bgm!=='__silence_bgm__')assert.ok(bgm.includes(`id:'${r.bgm}'`),r.bgm);
}
const words=pro.map(l=>l.t||l.fxText||'').join('\n');
assert.equal((words.match(/ムー/g)||[]).length,1);
assert.ok(words.indexOf('ムー')>words.indexOf('音の途中で途切れた'));
assert.ok(!words.includes('ムーさん')&&!words.includes('むー♪'));
assert.equal(pro.filter(l=>l.bq0Se?.includes('sing')).length,1);
assert.equal(pro.filter(l=>l.bq0Se?.includes('bell')).length,1);
assert.ok(!pro.some(l=>l.bq0Se?.includes('keys')));
assert.ok(pro.some(l=>l.t==='外に出た人が帰ってこられるように、鍵はかけないっちー'));
const silent = pro.findIndex(l=>l.bq0Amb==='none');
assert.ok(silent>pro.findIndex(l=>l.bq0Motion==='silence'));
assert.ok(!pro.slice(silent).some(l=>l.bq0Se||l.bgm));
assert.ok(!pro.slice(silent).some(l=>l.fxText?.includes('鍵を回した')));
assert.ok(app.includes("if ((bq0Sound || bqStorySound)?.music === '__silence_bgm__') return '__silence_bgm__';")&&app.includes("const bq0AudioRoute = typeof beatQuestPrologueNo === 'function' && beatQuestPrologueNo(eventReplay?.id) > 0;")&&app.includes('beatQuestPrologueNo(eventReplay?.id) > 0'));
console.log(`第0章${pro.length}行・3つの回想・第1話の戦いの間・声の順番・無音 OK`);

(async () => {
  const js = range(read('monster-hero/src/parts/39-beat-quest-starter.jsx'), 'const beatQuestOpeningRoute =', 'const BeatQuestOpeningHost =');
  const keys = ['opening-parcel', 'opening-young', 'opening-trip-done'];
  for (let start=0; start<=3; start++) {
    const seen=['title-trip', ...keys.slice(0,start)], actions=[], marks=[];
    const env={beatQuestOpeningSkip:()=>false,beatQuestTutorialLoad:async()=>({seen}),bqtReduced:()=>false,
      beatQuestSlotStale:()=>false,beatQuestTutorialMark:async id=>{marks.push(id);seen.push(id);},
      beatQuestPlayStory:(id,done)=>actions.push({id,done}), BEAT_QUEST_OPENING_ASK:{set:x=>actions.push({id:'trip',done:x.go})}};
    vm.createContext(env); const play=vm.runInContext(js+';beatQuestOpeningRoute',env); let finished=0;
    const started=play(()=>finished++); const expected=['bq_ch1_ep1_parcel','bq_ch1_ep1_prologue','trip'];
    for (let step=start;step<3;step++){
      await new Promise(r=>setImmediate(r));assert.equal(actions.length,1); const item=actions.pop();
      assert.equal(item.id,expected[step]);assert.deepEqual(marks,keys.slice(start,step),'見ている途中は読了にしない');item.done();
    }
    await started;assert.equal(finished,1);assert.deepEqual(marks,keys.slice(start));assert.deepEqual(seen,['title-trip',...keys]);
  }
  const guide=read('monster-hero/src/parts/39-beat-quest-guide.jsx');
  const reset=range(guide,'const beatQuestGuideOwner =',';')+';'+range(guide,'const beatQuestGuideHere =',';')+';'+range(guide,'const beatQuestGuideRestart =','// c …');
  const env={beatQuestTutorialLoad:async()=>({seen:['hub-open','other',...keys]}),beatQuestGuideStop:async()=>{},
    beatQuestTutorialNormalize:v=>v,storeSet:async(k,v)=>{env.saved=v;},BEAT_QUEST_TUTORIAL_KEY:'tutorial',Event,
    window:{dispatchEvent:()=>{}},beatQuestTutorialCache:null,beatQuestTutorialSaved:new Set()};
  vm.createContext(env); await vm.runInContext(reset+';beatQuestGuideRestart()',env);
  assert.deepEqual(plain(env.saved.seen),keys,'案内のやり直しで物語3区間は巻き戻らない');
  console.log('開く順と4つの中断位置、未完の旅の再開・案内の再開 OK');
})().catch(e=>{console.error(e);process.exitCode=1});

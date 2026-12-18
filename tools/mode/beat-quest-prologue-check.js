#!/usr/bin/env node
// 第0章は最初の相棒を持たない人にだけ、今ある第1話の前へ差す。進み具合の書き換え・報酬・図鑑項目は足さない。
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
 range(ui,'const beatQuestStoryNormalize =','// 話ごとの山場の敵'),
 range(ui,'const beatQuestLiveStoryOf =','// お話を流して、閉じたら'),
 range(ui,'const beatQuestPrologueFirstVisit =','const beatQuestStoryCanSkip'),
 'const beatQuestStoryChapterAt = n => n===1?{base:0,ch:BEAT_QUEST_STORY_CH1}:n===2?{base:10,ch:BEAT_QUEST_STORY_CH2}:null;',
 'const beatQuestStoryEpisode = n => n>0&&n<=10?BEAT_QUEST_STORY_CH1.episodes[n-1]:BEAT_QUEST_STORY_CH2.episodes[n-11];',
 'const beatQuestStoryIdOf = (n,part)=>"dummy";',
].join('\n'),scope);
const check = (js) => vm.runInContext(js,scope);
const plain = (x) => JSON.parse(JSON.stringify(x));
const pro = plain(check('BEAT_QUEST_STORY_PROLOGUE'));
const live = plain(check('beatQuestLiveStoryOf(BEAT_QUEST_STORY_PROLOGUE_ID).script'));
const old = plain(check('beatQuestLiveStoryOf("bq_ch1_ep1_pre").script'));
const table = read('monster-hero/data/breeder.js');
assert.equal(plain(check('beatQuestStoryChapters().map(c=>c.chapter)')).join(','),'1,2','第3章以降は未実装のまま');
const oldCard=old.findIndex(l=>l.bandBig&&l.frame==='game');
assert.ok(oldCard>0);
assert.deepEqual(live.slice(0,oldCard),old.slice(0,oldCard),'外側と既存題字は同じ');
assert.deepEqual(live.slice(oldCard,oldCard+pro.length),pro,'第0章の全行が順番どおり');
assert.deepEqual(live.slice(oldCard+pro.length+1),old.slice(oldCard+1),'第1話の一声と相棒選びの前は同じ');
assert.match(live[oldCard+pro.length].fxText,/第1話 旅立ちの朝/);
assert.equal(live.filter(l=>l.fxText?.startsWith('第0章')).length,1);
assert.equal(old.filter(l=>l.fxText?.startsWith('第0章')).length,0);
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
assert.ok(app.includes("if (bq0Sound?.music === '__silence_bgm__')")&&app.includes("eventReplay?.id === BEAT_QUEST_STORY_PROLOGUE_ID"));
// 本物の読み口で調べる。旧キーや別名の控えに試し書き・退避もしない。
(async () => {
let writes=0;
scope.window.localStorage.setItem=scope.window.localStorage.removeItem=()=>{writes++;throw Error('書いてはいけない')};
const fresh='beatQuestPrologueFirstVisit({started:[],cleared:[]},null,false)';
assert.ok(await check(fresh));
assert.ok(!await check('beatQuestPrologueFirstVisit({started:[1],cleared:[]},null,false)'));
assert.ok(!await check('beatQuestPrologueFirstVisit({started:[],cleared:[1]},null,false)'));
assert.ok(!await check('beatQuestPrologueFirstVisit({started:[],cleared:[]},{pick:"Mocchi"},false)'));
assert.ok(!await check('beatQuestPrologueFirstVisit({started:[],cleared:[]},null,true)'));
scope.window.localStorage.getItem=()=>JSON.stringify({started:[1],cleared:[1]});
assert.ok(!await check(fresh),'試遊版の記録を削除も上書きもしない');
scope.window.localStorage.getItem=()=>'{壊れている';
assert.ok(!await check(fresh),'読めない記録に触らず旧入口を使う');
scope.window.localStorage.getItem=()=>{throw Error('読めない')};
assert.ok(!await check(fresh),'読み込み不能でも新規としない');
for (const raw of ['null','[]','{}']) { scope.window.localStorage.getItem=()=>raw;assert.ok(!await check(fresh),'形が違う記録も新規としない'); }
const keys=[];
scope.window.storage={get:async(k,shared)=>{keys.push([k,shared]);return {value:JSON.stringify({started:[1],cleared:[]})}},set:()=>{writes++;}};
assert.ok(!await check(fresh),'第1話を始めている共有でない記録も読む');
assert.deepEqual(keys,[['mh_beat_quest_story_v1',false]]);
scope.window.storage.get=async()=>null;
assert.ok(await check(fresh),'旧記録がない端末だけを初めての入口へ');
// どちらの読み口でも、両方とも明示的に空のときだけ初参加。壊れた話番号も保存の跡として扱う。
for (const host of [false,true]) {
  for (const [started,cleared,expected] of [[[],[],true],[['wrong'],[],false],[[],[null],false],[[0],[],false]]) {
    const raw=JSON.stringify({v:1,started,cleared});
    scope.window.localStorage.getItem=()=>raw;
    scope.window.storage=host?{get:async()=>({value:raw}),set:()=>{writes++},delete:()=>{writes++}}:null;
    assert.equal(await check(fresh),expected,'旧記録の配列は空かだけで判断: '+raw);
  }
}
assert.equal(writes,0,'旧記録・控え・試し書きのすべてが0回');
console.log(`第0章${pro.length}行・最初の入口・既存データ・声の順番・無音・第1話接続 OK`);
})().catch(err=>{console.error(err);process.exitCode=1});

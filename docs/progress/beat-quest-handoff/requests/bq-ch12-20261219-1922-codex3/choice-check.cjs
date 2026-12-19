// 第119話の問いに返事する。本編の前半と回想のどちらも進み方が同じか、保存を使わず確認する。
// リポジトリ直下から node <資料の場所>/choice-check.cjs
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const readline = require('node:readline');
const vm = require('node:vm');
const data = fs.readFileSync('monster-hero/data/assistants.js', 'utf8');
const slice = (from, to) => {
  const a = data.indexOf(from), b = data.indexOf(to, a + 1);
  assert(a >= 0 && b > a, from);
  return data.slice(a, b);
};
const chapter = vm.runInNewContext(slice('const BEAT_QUEST_STORY_CH12 = ', '// </beat-quest-story-ch12>') + '\nBEAT_QUEST_STORY_CH12');
const near = chapter.episodes[8], last = chapter.episodes[9];
assert.equal(near.title, 'もう一度、聞く');
assert.equal(last.title, '朝を鳴らす');
const start = ep => [...ep.card, ...ep.start, ...ep.side, ...ep.boss];
assert(!start(last).some(line => /覚醒|復活|大きくなったな/.test(line.t || line.fxText)));
assert(!start(last).some(line => line.who === 'npc_mu_home'));
assert(last.end.some(line => line.who === 'npc_mu_home' && line.t === '……みゅあ。大きくなったな。'));
assert(last.end.some(line => line.t === '……おかえり、お父さん。'));
assert(last.end.some(line => line.t === '{name}、起きて！ ……今日は、あたしの誕生日ぢゃん！'));
assert.equal(last.battle.length, 14);
assert(chapter.outEnd.some(line => line.fxText?.includes('奈落の楽譜庫')));
(async () => {
  // 共通画面から選択と「次へ」の処理だけを取り出す。
  const lines = readline.createInterface({input:fs.createReadStream('monster-hero/src/parts/60-app.jsx')});
  let source = '';
  for await (const line of lines) {
    if (line.includes('const bqOffer =') || source) source += line + '\n';
    if (source && line.includes('if(!last){ setEventReplay(')) break;
  }
  assert(source.includes('bqReply') && source.includes('bqAskAgain'));
  const read = new Function('script','eventReplay','storyMore',`
    const step = eventReplay.step, line = script[step], last = false, storyCurSub = eventReplay.sub || 0;
    let out = eventReplay;
    const setEventReplay = f => {out = f(out);};
    ${source}
    };
    return { bqOffer, reply: yes => { bqReply(yes); return out; }, tap: () => { next(); return out; } };
  `);
  let count = 0;
  for (const replay of [false,true]) {
    const script = [...start(near), ...(replay ? near.end : [])];
    const offers = script.map((line, i) => line.bqOffer ? i : -1).filter(i => i >= 0);
    assert.equal(offers.length, 2);
    for (const initial of [0,1,3]) for (const second of [0,1,3]) {
      const n = [initial,second];
      let state = {id:replay?'bq_ch12_ep9':'bq_ch12_ep9_start', step:0, sub:0};
      let long = 0, short = 0, refusals = 0;
      for (let guard=0; guard<160 && state.step < script.length; guard++) {
        state.shownAt = 0;
        const line = script[state.step], page = read(script,state,false);
        if (page.bqOffer) {
          const at = offers.indexOf(state.step);
          assert.equal(at,refusals);
          assert.equal(page.tap(),state);
          const firstHalf = read(script,state,true);
          assert(!firstHalf.bqOffer);
          const split = firstHalf.tap();
          assert.equal(split.step,state.step);
          assert.equal(split.sub,1);
          const yes = n[at] > 0;
          if (yes) n[at]--; else refusals++;
          state = page.reply(yes);
        } else {
          if (line.bqStop==='all') long++;
          if (line.bqStop==='short') short++;
          if (line.bqStop==='stage') assert.equal(refusals,2);
          state = page.tap();
        }
      }
      assert.equal(state.step,script.length);
      assert.equal(refusals,2);
      assert.equal(long,Math.min(1,initial+second));
      assert.equal(short,Math.max(0,initial+second-1));
      count++;
    }
  }
  console.log('第119話の本編と回想、返事の組み合わせ'+count+'通り、空押しと改ページ、第120話の別れ・朝を確認');
})().catch(e=>{ console.error(e);process.exitCode=1; });

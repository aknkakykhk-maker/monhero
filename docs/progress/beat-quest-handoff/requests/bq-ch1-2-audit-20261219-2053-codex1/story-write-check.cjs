// プロジェクトルートで node story-write-check.cjs を実行。保存先はこの検査の Map だけ。
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict')
const read = file => fs.readFileSync('monster-hero/src/parts/' + file + '.jsx', 'utf8')
const src = read('80-screen-rhythm-quest')
const take = (from, to) => {
  const a = src.indexOf(from), b = src.indexOf(to, a)
  assert(a >= 0 && b > a)
  return src.slice(a, b)
}
const body = read('25-storage').split('// 「次の1件が書けるか」')[0]
  + '\n' + take('const BEAT_QUEST_STORY_KEY =', '// 話ごとの山場')
  + take('const BEAT_QUEST_STORY_NONE', '// 物語の遠征を始める')
  + take('const beatQuestStoryFinish =', '// いま横の低い画面')
  + '\n;({ finish: beatQuestStoryFinish, load: beatQuestStoryLoad, key: BEAT_QUEST_STORY_KEY })'
const run = async (source, no, fails, win) => {
  const disk = new Map(), events = []
  let calls = 0, endings = 0, resolve
  const ends = new Promise(r => { resolve = r })
  const scope = () => vm.runInNewContext(source, {
    Event, Date, console, beatQuestStoryIdOf: n => n, beatQuestPlayStory: () => { endings++ },
    window: {
      dispatchEvent(event) { events.push(event.type); resolve() },
      localStorage: {
        getItem: k => disk.get(k) ?? null, removeItem: k => disk.delete(k),
        setItem(k, v) {
          if (k === key && ++calls <= fails) throw Error('一時的に保存できない')
          disk.set(k, v)
        }
      }
    }
  })
  const { key, finish } = scope()
  const started = Array.from({length: no}, (_, i) => i + 1)
  const cleared = started.slice(0, -1)
  disk.set(key, JSON.stringify({ v:1, started, cleared }))
  finish(no, win)
  if (win) await ends
  else await new Promise(r => setImmediate(r))
  const progress = JSON.parse(JSON.stringify(await scope().load()))
  assert.equal(endings, win ? 1 : 0)
  assert.deepEqual(events, win ? ['mh-beat-quest-story'] : [])
  assert.deepEqual(progress.started, started)
  assert.deepEqual(progress.cleared.slice(0, no - 1), cleared)
  assert.equal(disk.size, 1)
  return {calls, cleared:progress.cleared.length}
}
;(async () => {
  for (let no = 1; no <= 20; no++) {
    for (const [fails, win, attempts, cleared] of [[0,true,1,no],[1,true,2,no],[2,true,2,no-1],[0,false,0,no-1]]) {
      const got = await run(body,no,fails,win)
      if (no === 1 || no === 11) console.log({no, fails, win, ...got})
      assert.deepEqual(got, {calls:attempts, cleared})
    }
  }
  console.log('第1〜20話 × 通常勝利／一時障害／継続障害／敗北 = 80件 OK')
})()

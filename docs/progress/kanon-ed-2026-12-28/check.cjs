/* node check.cjs [--sync]   試写用の進行表、原稿、分岐、素材、各コマの文字の配置を確認する。 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const script = read('../event-xmas-2026/SCRIPT.md');
const plan = JSON.parse(read('game/timeline.json'));
const html = read('game/index.html');
const embedded = /(<script type="application\/json" id="local-data">)([^<]*)(<\/script>)/;
if (process.argv.includes('--sync')) {
  const text = JSON.stringify(plan).replaceAll('<', '\\u003c');
  fs.writeFileSync(path.join(__dirname, 'game/index.html'), html.replace(embedded, (_, a, b, c) => a+text+c));
}
assert.deepEqual(JSON.parse(read('game/index.html').match(embedded)[2]), plan, 'node check.cjs --sync で試写用データも更新');
assert.equal(plan.title.end, plan.duration);
assert.equal(plan.duration * plan.fps, 7797);
assert.equal(plan.entry.ending, 'END-G');
assert.equal(plan.entry.after, 'G-21');
assert.equal(plan.entry.next, 'OUT-G-1');
assert.equal(plan.dedication.lines.join(''), 'この聖夜を、最後まで見届けてくれたあなたへ');
assert.ok(plan.dedication.end < plan.title.start);
assert.ok(plan.lyrics.at(-1).end < plan.dedication.start);
const reply = read('REPLY-1.md');
function cast(section, next) {
  return reply.split('**'+section+'**')[1].split('**'+next+'**')[0].trim().split('/').map(r => r.split('　').at(-1));
}
const wanted = [...cast('出演','12年前の聖夜'), ...cast('12年前の聖夜','カノンの息子'), 'きゅうこ'];
assert.deepEqual(plan.roll.names.map(r => r.name), wanted);
assert.ok(plan.roll.names.every(r => !('role' in r)));
assert.ok(plan.roll.speed > 10);
const lyrics = read('game/'+path.dirname(plan.previewTrack)+'/README.md').split('## 歌詞')[1].split(/\r?\n/).filter(x => x.trim());
assert.deepEqual(plan.lyrics.map(r => r.text), lyrics);
assert.equal(lyrics.length, 38);
assert.ok(fs.statSync(path.join(__dirname, 'game', plan.previewTrack)).size > 0);
const normalize = s => s.replaceAll('!', '！').replaceAll(' ', '');
for (const shot of plan.memories) {
  assert.ok(script.includes('| '+shot.ref+' |'), shot.id+' の台本');
  for (const quote of shot.words) {
    const row = script.split('| '+quote.ref+' |')[1].split('\n')[0];
    assert.ok(normalize(row).includes(normalize(quote.lines.join(''))), quote.ref);
    assert.ok(shot.start <= quote.start && quote.end <= shot.end && quote.start < quote.end);
  }
  for (const id of [shot.background, ...shot.actors.map(actor => actor.art)]) {
    assert.ok(plan.art[id].source, shot.id+' の素材 '+id);
  }
}
const roots = ['cast','layers','scenes'];
const media = roots.flatMap(sub => fs.readdirSync(path.join(__dirname, 'game', sub)).map(f => sub+'/'+f));
assert.deepEqual(media.sort(), [plan.climax.file, ...Object.values(plan.art).map(row => row.file)].sort());
const size = media.reduce((n, f) => n+fs.statSync(path.join(__dirname, 'game', f)).size, 0);
assert.ok(size <= 25000000);
for (const [id, art] of Object.entries(plan.art)) {
  if (!art.source) continue;
  const source = id.startsWith('title_') ? art.source : '../../../monster-hero/images/'+art.source;
  const original = fs.readFileSync(path.join(__dirname, source));
  if (art.source.endsWith('.webp')) {
    assert.ok(original.equals(fs.readFileSync(path.join(__dirname, 'game', art.file))), id+' の元絵');
  }
}
console.log('歌詞', lyrics.length, '名前', wanted.length, '画像・無音動画', size, 'バイト');
require('./game/film.js');
// 画面合成のうち文字だけを全コマで実行。明朝の字幅は全角で見積もる。
const noop = () => {};
const canvas = (width, height) => {
  const ctx = new Proxy({createRadialGradient:() => ({addColorStop:noop})}, {get: (obj,key) => obj[key] || noop});
  return {width,height,getContext:()=>ctx};
};
const declarations = {atsu:'謎は全て解けた！',sorashido:'真実はいつもひとつ！'};
for (const [mode, [w,h]] of Object.entries(plan.base)) {
  for (const [lead, line] of Object.entries(declarations)) {
    const picture = Object.assign(Object.create(KanonPicture.prototype), {
      data:plan, lead, images:new Map(), w,h, vertical:h>w, mode, sx:1, sy:1,
      shots:plan.memories.filter(s => !s.lead || s.lead === lead),
      ctx:canvas(w,h).getContext(), sky:noop, dial:noop, particles:noop, memory:noop,
      climax:noop, epilogue:noop
    });
    const rolls = new Map(), keys = new Set();
    const family = plan.memories.filter(s => s.id === 'musicbox' || s.id === 'gift');
    let time, boxes;
    picture.line = (text,style,x,y,size,tracking,limit,alpha=1) => {
      if (alpha < .04) return;
      const str = text.replace(/\([^)]+\)/g,'');
      const width = Math.min(limit, str.length*size + (str.length-1)*tracking);
      const height = size * (width === limit ? Math.min(1, limit/(str.length*size)) : 1);
      const left=x-width/2, right=x+width/2, top=y-height/2, bottom=y+height/2;
      const ctx = mode+' '+lead+' '+time+'秒 '+text;
      assert.ok(left>=0 && right<=w && top>=0 && bottom<=h, ctx+' が画面外');
      for (const b of boxes) {
        assert.ok(left>=b.right || right<=b.left || top>=b.bottom || bottom<=b.top, ctx+' と '+b.text+' が重なる');
      }
      boxes.push({text,left,right,top,bottom});
      if (style==='key') keys.add(text);
      if (style==='name') {
        assert.ok(time>=plan.lyrics[0].start && time<275, ctx);
        if (family.some(s => s.start <= time && time < s.end)) {
          assert.ok(['カノン','幼いきゅうこ'].includes(text), ctx+' が別の親子の絵に重なる');
        }
        const last = rolls.get(text);
        if (last) assert.ok(Math.abs((last.y-y)/(time-last.time)-plan.roll.speed)<.001, ctx+' の速度');
        rolls.set(text,{time,y});
      }
    };
    for (let i=0;i<plan.fps*plan.duration;i++) {
      boxes = [];
      time = i/plan.fps;
      picture.render(time);
      if (i===Math.round(151.8*plan.fps)) {
        assert.ok(['カノン','幼いきゅうこ'].every(name => boxes.some(b => b.text===name)));
      }
      if(time>=plan.title.start) assert.equal(boxes.length, 0);
    }
    assert.deepEqual([...rolls.keys()], wanted);
    assert.deepEqual([...keys], [line,'……ただいま']);
    console.log(mode, lead, plan.fps*plan.duration, 'コマ', line);
  }
}

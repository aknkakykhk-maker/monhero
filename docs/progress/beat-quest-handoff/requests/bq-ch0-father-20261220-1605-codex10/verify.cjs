const assert=require('node:assert/strict'),vm=require('node:vm'), fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
const data=read('monster-hero/data/assistants.js'), doc=read('docs/progress/beat-quest-story-2026-12-11/ch0-script.md');
const get=t=>t.split('const BEAT_QUEST_STORY_PROLOGUE = Object.freeze(')[1].split(']);')[0]+']';
const json=t=>JSON.parse(JSON.stringify(vm.runInNewContext(t,Object.create(null),{timeout:300})));
const rows=json(get(data));
const inside=Array.from(doc.matchAll(/^{ .* },$/gm),m=>m[0]).join('\n');
const docRows=json('['+inside+']');
const keys=['bg','who','t','e','band','bandBig','frame','fxText'];
assert.deepEqual(docRows,rows.map(row=>Object.fromEntries(Object.entries(row).filter(([k])=>keys.includes(k)))));
const words=rows.map(r=>[r.fxText,r.t].filter(Boolean).join(' '));
const order=['誕生日の朝は','歌い手','いちばん後ろのお客さん','手を振ってね','歌声が小さく','ひと息だけ','同じ音符','声が出なく','両手を振った','小さく手を振り返した','亡くなって','手、出してよ','誕生日の前の晩','鐘は鳴らない','歌の旅','もう一回寝る','鳴らなかったのは','次の声が来ない','パン屋さんの歌も','鈴は','あの笛','音の途中で途切れた','窓の音もしなかった','振り返してくれた','ムー','{name}'];
let last=-1;for(const w of order){let idx=words.findIndex(t=>t.includes(w));assert.ok(idx>last,w);last=idx;}
const step=w=>words.findIndex(t=>t.includes(w));
assert.ok(!words.join('').match(/むー|ムーさん|譜面|黒い楽団|子守歌|魔王/));
assert.equal(words.join('').split('ムー').length,2);
assert.equal(rows.filter(r=>r.bq0Se?.includes('sing')).length,1);
assert.equal(rows.filter(r=>r.bq0Se?.includes('bell')).length,1);
assert.equal(rows[step('口は動いてる')].bgm,'__silence_bgm__');
assert.deepEqual(rows[step('パン屋さんの歌も')].bq0Se,['window']);
assert.deepEqual(rows[step('あの笛')].bq0Se,['whistle']);
assert.equal(rows[step('窓の音もしなかった')].bq0Amb,'none');
assert.ok(!rows.slice(step('窓の音もしなかった')).some(r=>r.bq0Se||r.bgm||r.bq0Amb&&r.bq0Amb!=='none'));
assert.ok(!rows.slice(step('歌の旅')).some(r=>r.who==='bq0_father'||r.bq0People?.includes('bq0_father')));
assert.ok(!rows.slice(step('亡くなって')).some(r=>r.who==='bq0_mother'||r.bq0People?.includes('bq0_mother')));
assert.equal(rows.length,64);
assert.deepEqual(rows.flatMap((r,i)=>r.bgm?[[i+1,r.bgm]]:[]),[
  [1,'original_home'],[13,'__silence_bgm__'],[14,'close_to_your_heart_alt'],
  [39,'melo_erfolg_piano'],[56,'__silence_bgm__']
]);
assert.deepEqual(rows[45].bq0Se,['steps']);
assert.ok(!rows.slice(45).some(r=>r.who==='bq0_father'||r.bq0People?.includes('bq0_father')));
assert.ok(!rows.slice(46,53).some(r=>r.bq0Se));
console.log('OK',rows.length,'行の台本・背景・話者・表情・本文、',order.length,'箇所の順序、登場人物、歌声と鐘、曲・笛・環境音の停止、正体の伏せ方');

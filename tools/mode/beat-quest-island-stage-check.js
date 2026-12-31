#!/usr/bin/env node
// 第3章の山場の絵を実際の戦場のCSSで並べて見る。章の印・ユーザーの保存・外のサーバーは使わない。
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const js = require('@babel/core'), browser = require('playwright')[process.env.BQ_BROWSER || 'chromium'];
const root = path.resolve(__dirname, '../../monster-hero'), dir = process.env.SHOT_DIR;
const part = (n) => fs.readFileSync(path.join(root, 'src/parts/39-beat-quest-' + n + '.jsx'), 'utf8');
const css = (n, k) => part(n).split('const BEAT_QUEST_' + k + '_CSS = `')[1].split('`')[0];
const scene = [
  ['bq3-sand-crab.png', 'beach'], ['bq-mimic.png', 'grove'], ['bq3-nest-bird.png', 'bell_town'], ['bq-story/24.webp', 'chest_cape'],
  ['bq-story/25.webp', 'herb_hill'], ['bq3-hermit-crab.png', 'island_quay'], ['bq3-tag-serpent.png', 'storehouse'],
  ['bq-blackband-member.png', 'island_quay'], ['bq-story/29.webp', 'beach'], ['bq-story/30.webp', 'chest_cape'],
];
const constructors = part('turn').split('\n').filter(l => /^const beatQuestPort(Move|Foe) = /.test(l)).join('\n');
const drawFx = part('battle').split('const beatQuestPortDraw = ')[1].split('const BeatQuestPortEffect = ')[0];
const app = js.transformSync([constructors, part('island'), 'const beatQuestPortDraw = '+drawFx, part('island-box'), part('island-stage'), part('island-story'), `
const beatQuestMonImg = n => 'images/monsters/' + scene[n-21][0];
window.draw=(round,down,wide)=>ReactDOM.render(<>
  <style>{BEAT_QUEST_ISLAND_STAGE_CSS}</style>
  {scene.map(([name,bg],i)=>{
    const no = i+21, foe = {sp:no,island:{no,loose:round>=3,tag:3,sand:1},kind:'boss',hp:round>2?300:900,hpMax:1000};
    return <div className={wide?'bqp-wide':''} key={no}>
      <div className="bqp-field" style={{backgroundImage:'url(images/story-bg/bq3_bg_'+bg+'.jpg)'}}>
        <BeatQuestIslandField b={{foe,round}} stage={beatQuestIslandStage(foe)} down={down}/>
      </div>
    </div>;
  })}
</>,document.querySelector('main'));
const BEAT_QUEST_STORY_FOES = Object.fromEntries(scene.map((_,i)=>[i+21,{sp:i+21}]));
window.cast = Object.values(BEAT_QUEST_ISLAND_CAST).map(m=>m.src());
window.rings = [];
const Audio_ = { fgPlaySeFile:(name,o) => window.rings.push(o.rate) };
window.drawCue = (fx,wide,live) => ReactDOM.render(<section style={{position:'fixed',inset:0,'--story-sheet-h':wide?'255px':'300px'}}>
  <style>{BEAT_QUEST_ISLAND_STORY_CSS}</style>
  <BeatQuestIslandCue cue={fx} key={fx} live={live} wide={wide}/>
</section>,document.querySelector('main'));
window.nextText = beatQuestIslandNext;
window.checkMoves = (w,h) => {
  const cv = document.createElement('canvas'); cv.width=w;cv.height=h;
  const g = cv.getContext('2d',{willReadFrequently:true}), unit=Math.min(w,h);
  const b = {foe:{kind:'boss',island:{no:30}}};
  const moves = Object.values(BEAT_QUEST_ISLAND_FOES).flatMap(row=>[row.road,...row.skills]).concat(Object.values(BEAT_QUEST_ISLAND_SECOND));
  const all = moves.map(m=>[m.name,m.target,'foe']).concat([['烈火舞槍','one','ally']]);
  const unique=new Set();
  for (const [tech,target,k] of all) {
    const look=beatQuestIslandMoveLook(b,{k,tech});
    if (!look || beatQuestIslandMoveLook({foe:{}},{k,tech})) throw Error(tech);
    unique.add(tech);
    const ends = target==='all' ? [.16,.32,.49].map(x=>[w*x,h*.73]) : [[w*.3,h*.64]];
    for (const t of [690,1150,1500,1610,1870]) {
      g.clearRect(0,0,w,h);
      beatQuestPortDraw(g,{w,h,unit,origin:[w*.67,h*.32],ends,walls:[],guard:null,spout:[w*.66,h*.27],roof:18},look,t,false,{});
      if (t===1610 && !new Uint32Array(g.getImageData(0,0,w,h).data.buffer).some(x=>x)) throw Error(tech+'の当たり');
    }
  }
  b.over='win';
  if (beatQuestIslandMoveLook(b,{k:'ally',tech:'打撃'})!==BEAT_QUEST_ISLAND_END_WAVE) throw Error('大波');
  for(const no of [24,29]) {
    b.foe.island.no=no;
    if (beatQuestIslandMoveLook(b,{k:'ally',tech:'打撃'})!==BEAT_QUEST_ISLAND_FINISH) throw Error('競走');
  }
  return [all.length,unique.size,Object.keys(BEAT_QUEST_ISLAND_MOVES).length];
};
window.waveSrc=()=>BEAT_QUEST_ISLAND_STAGE.get(30)?.art.body;
`].join('\n'), { presets: [require('@babel/preset-react')] }).code;
async function run() {
  const b = await browser.launch({ headless: true, executablePath: process.env.BQ_EXECUTABLE || require('./beat-quest-port-browser').chrome });
  try {
    if (dir) fs.mkdirSync(dir, { recursive: true });
    const p = await b.newPage({ viewport: { width: 1100, height: 640 }, reducedMotion: 'reduce' });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.route('**/*', rt => {
      const u = new URL(rt.request().url());
      if (u.hostname !== 'island.test') return rt.abort();
      if (u.pathname === '/') return rt.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="ja"><meta charset="utf-8"><main></main></html>' });
      const file = path.join(root, u.pathname);
      if (/^\/images\//.test(u.pathname) && fs.existsSync(file)) return rt.fulfill({ path:file });
      errors.push(u.pathname); return rt.abort();
    });
    await p.goto('http://island.test/');
    await p.addStyleTag({ content: css('battle', 'POLISH') + css('foe-look', 'FOE_STAGE') +
      'body{margin:0} main{display:grid;grid-template-columns:repeat(5,1fr)}main .bqp-field{height:320px}main .bqp-wide .bqp-field{height:160px}' });
    for (const name of ['react','react-dom']) await p.addScriptTag({ path:path.join(root, 'vendor/'+name+'.production.min.js') });
    await p.addScriptTag({ content:'const scene='+JSON.stringify(scene)+';\n'+app });
    for (const wide of [false,true]) {
      await p.setViewportSize({ width:wide?1600:1100, height:wide?320:640 });
      for (const r of [1,2,3,4,5]) {
        await p.evaluate(([r,wide]) => window.draw(r===5?2:r,r===5,wide), [r,wide]);
        await p.waitForFunction(() => document.querySelectorAll('[data-beat-quest-foe-stage]').length === 10 && window.waveSrc().startsWith('blob:'), null, {timeout:5000});
        await p.evaluate(() => Promise.all(Array.from(document.images, im => im.decode())));
        const hit = await p.evaluate(() => Array.from(document.querySelectorAll('.bqis-score'), el=>[el.children.length,el.querySelectorAll('[data-lit]').length]));
        const row = [8,Math.min(r*2,8)];
        assert.deepEqual(hit,[row,row]);
        assert(await p.evaluate(() => Array.from(document.querySelectorAll('.bqis-score i')).every(el => {
          const rect=el.getBoundingClientRect(), field=el.closest('.bqp-field').getBoundingClientRect();
          return rect.left>=field.left && rect.top>=field.top && rect.right<=field.right && rect.bottom<=field.bottom && rect.width>8;
        })), '足跡と音符は八つとも戦場内');
        assert.equal(await p.locator('.bqis-strings > i').count(), r===5 ? 0 : 5);
        assert.equal(await p.locator('.bqis-stage [src*="/30.webp"]').count(), 0);
        assert.equal(await p.locator('.bqis-far[src*="/30.webp"]').count(), 1);
        assert.equal(await p.locator('.bqis-wave.clear').count(), r===5 ? 1 : 0);
        assert.equal(await p.locator('.island24 img.down,.island29 img.down').count(), 0);
        if (dir) await p.screenshot({ path:path.join(dir,(wide?'wide':'tall')+r+'.png'),animations:'disabled' });
      }
    }
    for (const size of [[320,568],[390,844],[844,390]]) {
      assert.deepEqual(await p.evaluate(size=>window.checkMoves(...size), size),[45,43,43]);
    }
    console.log('OK 42種の敵の技と烈火舞槍を3画面で描画・競走と波の決着');
    assert.deepEqual(await p.evaluate(() => window.cast), scene.map(([n]) => 'images/monsters/'+n));
    const cues=['address','unseal','ribbon','closed','open','herb','chest','bell','wave','shine','notes'];
    const draw = (fx,wide,live=false) => p.evaluate(a => window.drawCue(...a),[fx,wide,live]);
    for (const wide of [false,true]) {
      await p.setViewportSize(wide ? {width:844,height:390} : {width:390,height:844});
      for (const cue of cues) {
        await draw(cue,wide);
        assert.equal(await p.evaluate(x=>window.nextText(x),cue),({closed:'もう一度開ける',unseal:'ふたを閉じる'})[cue]||'次へ');
        if (cue==='address'||cue==='closed') {
          const tag=p.locator('.bqic-tag');
          assert.equal(await tag.innerText(),'チェレへ');
          assert(await tag.evaluate(e=>{const b=e.getBoundingClientRect(); const r=e.closest('[data-bq-island-fx]').getBoundingClientRect();return parseFloat(getComputedStyle(e).fontSize)>=14&&b.left>r.left&&b.right<r.right&&b.top>r.top&&b.bottom<r.bottom-4;}));
        }
        await p.evaluate(() => Promise.all(Array.from(document.images, im => im.decode())));
        assert(await p.evaluate(() => {
          const r = document.querySelector('.bqic-prop').getBoundingClientRect();
          return r.width>32 && r.height>32 && r.left>0 && r.top>0 && r.right<innerWidth && r.bottom<innerHeight;
        }),cue+'の位置');
        if(dir && ['address','unseal','closed','open'].includes(cue)) await p.locator('[data-bq-island-fx]').screenshot({path:path.join(dir,cue+(wide?'-wide':'-tall')+'.png')});
      }
    }
    assert.equal(await p.evaluate(()=>window.rings.length),0);
    await draw('chest',true); await draw('notes',true,true);
    await p.waitForFunction(()=>window.rings.length===8,null,{timeout:5000});
    const notes = await p.evaluate(()=>window.rings);
    assert.deepEqual(notes.map(x=>Math.round(Math.log2(x/notes[0])*12)),[0,2,4,2,0,2,4,7]);
    await draw('bell',false); await draw('notes',false,true);
    await p.waitForFunction(()=>window.rings.length===9,null,{timeout:3000});
    await draw('open',false); await p.waitForTimeout(350);
    assert.equal(await p.evaluate(()=>window.rings.length),9);
    console.log('OK 既存の絵10体・'+cues.length+'種の合図・八音の順・話を送る時の停止');
    assert.deepEqual(errors, []);
    console.log('OK 10体・縦横・4ラウンドと早期勝利・波の1コマと奥のチェレ・足跡と音符');
  } finally { await b.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1;});

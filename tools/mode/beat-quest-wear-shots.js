#!/usr/bin/env node
// 本物の戦闘画面に試着。ビルド後、Playwright の Chromium で実行。動画だけ ffmpeg も使う。
// node tools/mode/beat-quest-wear-shots.js Mocchi 出力先 photo t08 chest-pendant
// node tools/mode/beat-quest-wear-shots.js Suezo 出力先 film t14 all
// 撮影ごとに新しいブラウザ。立ち絵はこのページの中だけで等寸の合成結果を使い、ファイルへは戻さない。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const [sp, dir, type = 'photo', rank = 't08', mode = 'all'] = process.argv.slice(2);
const film = type === 'film';
const weapons = { Mocchi: 'sword', Tiger: 'spear', Suezo: 'staff' };
const set = ['chest-mantle', 'chest-pendant', 'chest-mask', 'charm-flower', 'arm-bangle'];
if (!Object.hasOwn(weapons, sp) || !dir || !['photo', 'film'].includes(type) || !['U', 't08', 't14'].includes(rank) ||
    ![...set, 'none', 'all', 'chest-vest', 'arm-gauntlet'].includes(mode) || (film && mode !== 'all')) throw Error('引数を確認してください');
const weapon = weapons[sp];
const out = path.resolve(dir);
fs.mkdirSync(out, { recursive: true });
const source = fs.readFileSync(path.join(ROOT, 'tools/mode/beat-quest-wield-shots.js'), 'utf8');
function extract(a, b) {
  const start = source.indexOf(a) + a.length;
  const end = source.indexOf(b, start);
  if (start < a.length || end < start) throw Error('「' + a + '」を確認してください');
  return eval('(' + source.slice(start, end).trim().replace(/;$/, '') + ')');
}
const INIT = extract('const INIT = ', '\n// 1戦を作る');
const BATTLE = extract('const BATTLE = ', '\n(async () => {');
const origin = 'http://localhost:37491';
async function game(page) {
  // HTTP サーバーを立てず、ゲーム本体と絵だけを手元のファイルから渡す。
  await page.context().route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) {
      if (url.hostname.includes('supabase')) return route.fulfill({ contentType: 'application/json', body: '[]' });
      return route.abort();
    }
    const file = path.resolve(ROOT, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT + '/') || !fs.statSync(file, { throwIfNoEntry: false })?.isFile())
      return route.fulfill({ status: 404, body: '' });
    // 配信される技のファイルには触れず、撮影用の応答だけに背中の描画を差し込む。
    if (film && sp !== 'Tiger' && file.endsWith('/bout-moves/beat-quest-' + sp.toLowerCase() + '.js')) {
      let body = fs.readFileSync(file, 'utf8');
      const insert = (from, to) => {
        if (!body.includes(from)) throw Error('技の描画位置が変わりました ' + from);
        body = body.replace(from, to);
      };
      insert('const o = { im, r: [x0 / z, y0 / z, (x1 - x0) / z, (y1 - y0) / z] }', 'const o = window.wearPose.art');
      if (sp === 'Mocchi') {
        insert("const TEX = ['bqmll'", "const TEX = ['bqWearCloth', 'bqmll'");
        insert('for (const n of RIG.order)', "if (!p.dry && (!p.only || p.only.includes('body'))) window.wearPose.back(c); for (const n of RIG.order)");
      } else {
        insert("o[f] = [...HIT", "o[f] = ['bqWearCloth', ...HIT");
        insert('enter(c, S, p); const t = p.tail', 'enter(c, S, p); window.wearPose.back(c); const t = p.tail');
      }
      return route.fulfill({ contentType: 'application/javascript', body });
    }
    return route.fulfill({ path: file });
  });
  await page.context().routeWebSocket(/.*/, ws => ws.close());
  await page.addInitScript(INIT);
  await page.addInitScript(() => localStorage.setItem('mh_beat_quest_open_guide_v1', JSON.stringify({ v:1, stop:true })));
  await page.clock.install();
  await page.goto(origin + '/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForSelector('.bd-tap, .mhb-start',{timeout:90000}); await page.evaluate(()=>document.querySelector('.bd-tap')?.click());
  await page.getByRole('button', { name: 'TAP TO START' }).click({ force:true, timeout:90000 });
  const wait = ms => page.waitForTimeout(ms);
  const on = selector => page.waitForSelector(selector, { timeout:90000 });
  const click = selector => page.evaluate(s => document.querySelector(s)?.click(), selector);
  await on('main.mh-home-scene');
  for (let i = 0; i < 8 && await page.evaluate(() => {
    const node = [...document.querySelectorAll('button')].find(b => b.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test(b.innerText.trim()));
    if (node) node.click();
    return !!node;
  }); i++) await wait(250);
  await click('[data-home-fac="rhythm"]');
  await on('[data-rhythm-mode-hub]');
  await click('[data-rhythm-mode-hub]');
  await on('[data-beat-quest-title-continue]:not([disabled])');
  await click('[data-beat-quest-title-continue]');
  await on('[data-rhythm-hub]');
  await wait(900);
  await click('[data-rhythm-hub-intro-ok]');
  await wait(300);
  await click('[data-rhythm-hub-quest]');
  await page.waitForFunction(() => typeof BEAT_QUEST_STORE === 'object' && typeof BeatQuestBattle === 'function' && document.querySelector('[data-beat-quest]'), null, { timeout:60000 });
  await wait(300);
  const wear = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-wear.jsx'), 'utf8');
  // 撮影中のページでだけ印を入れる。配信物も編集元も変更しない。
  await page.addScriptTag({ content: wear.replace('BEAT_QUEST_WEAR_ON = false', 'BEAT_QUEST_WEAR_ON = true') });
  await page.evaluate(async ([sp, rank, mode, set, film]) => {
    if (mode !== 'none') {
      const load = async src => { const im = new Image(); im.src = src; await im.decode(); return im; };
      const names = mode === 'all' ? set : [mode];
      const gear = Object.fromEntries(await Promise.all(names.map(async n => [n, await load('images/beat-quest-armor/' + n + '-' + rank + '.webp')])));
      const mon = ALL_PLAYER_MONSTERS[sp], base = await load(mon.imgUrl);
      if (film) window.wearPose = beatQuestWearPose(sp, base, gear);
      const cv = beatQuestWear(sp, base, gear);
      const url = URL.createObjectURL(await new Promise(done => cv.toBlob(done)));
      ALL_PLAYER_MONSTERS[sp] = { ...mon, imgUrl: url };
      if (msaStandSrc(sp) !== url) throw Error('立ち絵の読み込みを確認してください');
      beatQuestArtCache.clear(); beatQuestArtDone.clear(); BEAT_QUEST_BOUT_GEO.clear(); BEAT_QUEST_WIELD.stills.clear();
      // 選択中はマントの裾だけを揺らす。武器を持つ位置・倍率は選択画面の描き方にそろえる。
      window.prepareCape = async () => {
        const img = document.querySelector('.bqp-allies img');
        const side = Number([...beatQuestArtDone].find(([, v]) => v === img.src)[0].split('|')[2]);
        const arm = BEAT_QUEST_WIELD.of(BEAT_QUEST_STORE.get().battle.members[0]);
        const frames = [];
        for (let i = 0; i < 16; i++) {
          const body = beatQuestWear(sp, base, gear, 3100 * i / 16);
          const plain = await bakeDyedMonsterCanvas({ baseId: sp, src: url, loadedBase: body, masuColors: [], plainPlace: true }, side);
          const ready = await BEAT_QUEST_WIELD.onBody(plain, arm, url);
          frames.push(await load(await beatQuestCanvasUrl(ready)));
        }
        const start = img.src;
        window.breeze = async t => {
          const next = t < 0 ? start : frames[Math.round(t / 3100 * 16) % 16].src;
          if (img.src !== next) { img.src = next; await img.decode(); }
        };
      };
    }
    if (mode !== 'all') BEAT_QUEST_WIELD.shown = () => false;
    const times = new WeakMap();
    window.advanceCSS = ms => {
      for (const anim of document.getAnimations()) {
        let time = times.get(anim);
        if (time == null) {
          time = Number(anim.currentTime) || 0;
          try { anim.pause(); } catch {}
        } else time += ms * (anim.playbackRate || 1);
        times.set(anim, time);
        try {
          const end = anim.effect?.getComputedTiming().endTime;
          if (Number.isFinite(end) && time >= end) anim.finish();
          else anim.currentTime = time;
        } catch {}
      }
    };
  }, [sp, rank, mode, set, film]);
}

async function battle(page, scene) {
  const foe = scene === 'hurt' || scene === 'fall';
  await page.evaluate(ko => { window.__ko = ko; }, scene === 'fall');
  const id = await page.evaluate(BATTLE, [[[sp, weapon]], 1, 1, foe ? 'foe' : 'ally', foe ? '' : 'wa', mode === 'all']);
  await page.waitForFunction(armed => {
    const images = [...document.querySelectorAll('.bqp-allies img')];
    return images.length && images.every(i => i.complete && i.naturalWidth > 1 && i.hasAttribute('data-wield') === armed && (!armed || /^blob:/.test(i.src)));
  }, mode === 'all', { timeout:60000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.waitForTimeout(500);
  await page.waitForTimeout(700);
  if (scene==='attack') await page.evaluate(()=>window.prepareCape());
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 2000)));
  await page.evaluate(() => {
    for (const a of document.getAnimations()) {
      if (a.effect?.getComputedTiming().iterations === Infinity) a.currentTime = 1400;
    }
    window.advanceCSS(0);
  });
  return id;
}

async function movie(page) {
  const fps = 20, segs = [];
  const frames = fs.mkdtempSync(path.join(out, 'frames-'));
  let n = 0, tick = 0;
  async function step() {
    const ms = Math.round(1000 * (tick + 1) / fps) - Math.round(1000 * tick / fps);
    tick++;
    await page.clock.runFor(ms);
    await page.evaluate(m => window.advanceCSS(m), ms);
  }
  const shot = () => page.screenshot({ path:path.join(frames, String(n++).padStart(5, '0') + '.jpg'), type:'jpeg', quality:96 });
  for (const scene of ['attack', 'hurt', 'fall']) {
    const id = await battle(page, scene);
    const seg = { scene, from:n, hit:-1 };
    segs.push(seg);
    const foe = scene !== 'attack';
    for (let i = 0; i < (foe ? 15 : 100); i++) { await step(); if (!foe) await page.evaluate(t=>window.breeze(t),1400+i*1000/fps); await shot(); }
    if (!foe) await page.evaluate(()=>window.breeze(-1));
    seg.start = n;
    await page.evaluate(([id, foe]) => {
      window.__hit = 0;
      const judgments = foe ? { MARVELOUS:0, GREAT:0, MISS:40 } : { MARVELOUS:28, GREAT:6, MISS:6 };
      void beatQuestTurnDone({ judgments, fullCombo:false, cleared:true, precise:12 }, { turn:true, techId:foe ? null : id });
    }, [id, foe]);
    let seen = false, fell = false;
    for (let i = 0; i < fps * 15; i++) {
      await step();
      if (!seen) await page.waitForTimeout(38);
      const [now, hit, live, falling, lack] = await page.evaluate(() => [
        performance.now(), window.__hit, !!document.querySelector('.bqbout'), !!document.querySelector('[data-beat-quest-fell]'), BEAT_QUEST_BOUT.lack
      ]);
      // 共用の技表のうち、ミタラシ専用の左右の羽はモッチーに無い(beat-quest-mocchi.js の prep)。
      const missing = lack?.filter(k => !(sp === 'Mocchi' && ['bqmwl', 'bqmwr'].includes(k)) &&
        // 杖の熱視線は texArm.staff の表を使う。素手専用の表情と光は読まない。
        !(sp === 'Suezo' && !foe && ['bqsF_sly', 'bqsU_sly', 'bqsFlareP'].includes(k)));
      if (hit < 0 || missing?.length) throw Error(scene + ' 舞台に問題 ' + JSON.stringify({ hit, lack }));
      if (live) {
        if (!seen) seg.stage = n;
        seen = true;
        fell ||= falling;
        if (hit > 0 && seg.hit < 0 && now >= hit) seg.hit = n;
        await shot();
      } else if (seen) break;
    }
    seg.to = n;
    seg.fell = fell;
    console.log(sp, seg);
    if (!seen || seg.hit < 0 || fell !== (scene === 'fall')) throw Error('場面を確認できません ' + scene);
    await page.clock.resume();
    await page.waitForTimeout(350);
  }
  fs.writeFileSync(path.join(out, 'segs.json'), JSON.stringify({ fps:n/20, frames, segs }, null, 2));
  execFileSync('ffmpeg', ['-loglevel','error','-y','-framerate',n + '/20','-i',path.join(frames,'%05d.jpg'),'-an','-c:v','libx264','-threads','2','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,sp + '.mp4')]);
}

(async () => {
  const browser = await chromium.launch({ args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-compositing','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND'] });
  const page = await browser.newPage({ viewport:{width:390, height:844}, deviceScaleFactor:1, hasTouch:true, isMobile:true, serviceWorkers:'block', locale:'ja-JP' });
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message.slice(0,320)); });
  try {
    await game(page);
    if (film) await movie(page);
    else {
      await battle(page, 'stand');
      const file = path.join(out, mode + '.png');
      await page.screenshot({ path:file });
      console.log(sp, rank, mode, file, await page.locator('.bqp-allies img').first().boundingBox());
    }
    if (errors.length) throw Error('ページのエラー ' + errors.length + '件');
  } catch (err) {
    await page.screenshot({ path:path.join(out, mode + '-error.png'), timeout:12000 }).catch(() => {});
    throw err;
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });

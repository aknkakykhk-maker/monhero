#!/usr/bin/env node
// モンサク・助手3人の物語。差分を適用して配信用JSを作ったゲームのルートを引数で指定。
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const repo = path.resolve(process.argv[2] || '.');
const root = path.join(repo, 'monster-hero');
const js = path.join(root, 'game-system.compiled.js');
if (!fs.existsSync(js) || !fs.readFileSync(js, 'utf8').includes('data-msx-reader')) {
  throw Error('ゲームのルートと、1B の変更を反映した配信用JSを確認してください。');
}
const {
  quietBootSeed,
  updateNoticeSeed
} = require(path.join(repo, 'tools/boot/quiet-boot-seed'));
const {
  chromium
} = require(require.resolve('playwright', {
  paths: [path.join(repo, 'tools')]
}));

// 外部へのリクエストを止め、ゲームのファイルをそのまま読む。
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2'
};
function serve() {
  const app = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    let f;
    try {
      f = path.resolve(repo, '.' + decodeURIComponent(u.pathname));
    } catch {
      res.writeHead(400);
      res.end();
      return;
    }
    if (!f.startsWith(root + path.sep) || !fs.statSync(f, {
      throwIfNoEntry: false
    })?.isFile()) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.setHeader('Content-Type', types[path.extname(f).toLowerCase()] || 'application/octet-stream');
    fs.createReadStream(f).on("error", () => res.destroy()).pipe(res);
  });
  return new Promise((ok, ng) => app.once('error', ng).listen(0, '127.0.0.1', () => ok(app)));
}
async function openStory(browser, origin, w) {
  const h = w === 390 ? 844 : w === 320 ? 568 : 390,
    touch = w !== 844;
  const page = await browser.newPage({
    viewport: {
      width: w,
      height: h
    },
    locale: 'ja-JP',
    serviceWorkers: 'block',
    isMobile: touch,
    hasTouch: touch
  });
  page.setDefaultTimeout(45000);
  page.faults = [];
  page.missing = new Set();
  page.on('pageerror', e => page.faults.push(e.message));
  page.on('response', r => {
    if (r.status() === 404) page.missing.add(new URL(r.url()).pathname);
  });
  await page.context().route('**/*', r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
  if (page.context().routeWebSocket) await page.context().routeWebSocket('**/*', ws => ws.close());
  await page.addInitScript(quietBootSeed());
  await page.addInitScript(updateNoticeSeed());
  await page.addInitScript(() => {
    window.__mhSupabaseStubbed = true;
    localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({
      v: 1,
      seen: {
        open: 1,
        firstend: 1,
        prep: 1,
        turn: 1,
        train: 1,
        result: 1,
        rest: 1,
        shugyo: 1,
        cup: 1,
        match: 1,
        rematch: 1,
        event: 1,
        awake: 1,
        retire: 1
      }
    }));
    localStorage.setItem('mh_unlocked_monsters', JSON.stringify(['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Pixie', 'Undine', 'Kyubi']));
  });
  await page.goto(origin + '/monster-hero/index.html', {
    waitUntil: 'domcontentloaded',
    timeout: 120000
  });
  await page.waitForFunction(() => typeof MonheroSuccessScreen === 'function' && typeof msxLoad === 'function' && typeof MASMON_CALC !== 'undefined', null, {
    timeout: 90000
  });
  return page;
}
async function runCase({
  aid,
  ep,
  ch,
  route,
  retry
}) {
  // 各話の直前を再現する。直前までの選択は本体の計算で進める。
  async function setup() {
    const bond = 5,
      species = 'Mocchi',
      nick = 'もちまる',
      call = 'けんささん';
    const r = await msxLoad();
    if (!r) throw Error('msxLoad failed');
    const {
      SUC
    } = r;
    if (window.__msxRoot) window.__msxRoot.unmount();
    const team = ['Tiger', 'Undine', 'Golem', 'Pixie', 'Suezo', 'Kyubi'].filter(id => SUC.speciesList.includes(id)).map(species => ({
      kind: 'base',
      species
    }));
    const b3 = msxBeta3Rel();
    let s = SUC.newRun({
      id: 'qa-' + aid + '-' + ep + '-' + Date.now(),
      species,
      aid,
      team,
      aidBondLv: bond,
      assistFit: b3,
      hpAssist3: b3,
      atsuArrange3: b3 && aid === 'atsu',
      uketsugu3: b3,
      muaHalf: b3 && aid === 'mua',
      aidSkill3: b3,
      rankBeta3: b3
    });
    const turns = [3, 11, 23, 39, 42];
    const i = ep === 'special' ? 4 : ep - 1;
    for (let j = 0; j < i; j++) {
      s.turn = turns[j];
      const next = SUC.storyStep(s, j === 2 && route === 'bitter' ? 'b' : 'a');
      if (!next.out.ok) throw Error('cannot seed episode ' + (j + 1));
      s = next.state;
    }
    s.turn = turns[i];
    if (SUC.storyDue(s) !== ep) throw Error('storyDue mismatch: ' + SUC.storyDue(s) + ' at ' + s.turn);
    const run = {
      v: 1,
      id: s.id,
      s,
      wear: msxWearAtStart(aid),
      scn: 'hero',
      nick,
      colors: [],
      from: {
        base: species
      },
      items: [],
      used: 0,
      phase: 'story',
      out: {
        ep
      },
      log: [],
      startAt: Date.now()
    };
    localStorage.setItem('mh_monsuc_run_v1', JSON.stringify(run));
    const el = document.getElementById('msx-shot') || Object.assign(document.createElement('div'), {
      id: 'msx-shot'
    });
    document.body.appendChild(el);
    window.__msxRoot = ReactDOM.createRoot(el);
    window.__msxRoot.render(React.createElement(MonheroSuccessScreen, {
      onClose() {},
      callNameOf: () => call,
      bondLvOf: () => bond,
      debug: false
    }));
    return {
      aid: run.s.aid,
      turn: run.s.turn,
      ep: run.out.ep,
      rank: run.s.rankBeta,
      phase: run.phase,
      path: run.s.astory.path
    };
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const q = s => document.querySelector(s),
    opts = () => [...document.querySelectorAll('.msx .v-opt')];
  const tidy = s => (s || '').replace(/[\u200B-\u200D\uFEFF\s]/g, '');
  const notes = [],
    lines = [];
  const assert = (x, msg) => {
    if (!x) throw Error(msg);
  };
  const until = async fn => {
    for (let i = 0; i < 1200; i++) {
      if (fn()) return;
      await wait(7);
    }
    throw Error('timeout ' + fn.toString().slice(0, 120));
  };
  const click = b => {
    assert(b && !b.disabled, 'missing/disabled ' + b?.outerHTML?.slice(0, 80));
    ReactDOM.flushSync(() => b.click());
  };
  const next = () => click(q('[data-msx-next]')),
    prev = () => click(q('[data-msx-prev]'));
  const read = () => tidy(q('[data-msx-line]')?.innerText);
  const body = l => assert(read() === tidy(l.t), 'line ' + l.id + ' ' + read() + ' expected ' + l.t);
  let artCount = 0,
    back = 0;
  try {
    await msxSaveWait();
    const f = await setup();
    await until(() => q('[data-msx-view=home]'));
    click([...document.querySelectorAll('.msx button')].find(b => /続きから|結果を見る/.test(b.innerText)));
    if (retry && aid === 'atsu' && ep === 1 && ch === 'a') {
      const status = () => q('.msx [role=status]')?.innerText;
      await until(() => status()?.includes('読み込んでいます'));
      assert(!opts().length, 'early choices');
      assert(!q('[data-msx-line]'), 'early script');
      assert(!JSON.parse(localStorage.getItem('mh_monsuc_event_seen_v1') || '{}').ev?.['story.atsu.ep1'], 'early seen');
      await until(() => status()?.includes('読み込めませんでした'));
      assert(!opts().length, 'failed choices');
      assert(!JSON.parse(localStorage.getItem('mh_monsuc_event_seen_v1') || '{}').ev?.['story.atsu.ep1'], 'premature seen');
      click([...document.querySelectorAll('.msx button')].find(b => b.innerText.includes('もう一度読み込む')));
      await until(() => q('[data-msx-reader]'));
      console.info('retry passed');
    }
    await until(() => q('[data-msx-reader]'));
    const loadingChoices = !msxSuc.script.ready(aid) && opts().some(b => !b.disabled);
    await until(() => msxSuc.script.ready(aid) && read() && !read().includes('読み込'));
    if (loadingChoices) notes.push('choice before script');
    const s0 = JSON.parse(localStorage.getItem('mh_monsuc_run_v1'));
    const ctx = {
      aid,
      bond: 5,
      id: s0.id,
      turn: f.turn,
      mon: s0.nick,
      species: s0.s.species,
      callName: 'けんささん'
    };
    const se = msxSuc.script,
      id = se.SCENE.story(aid, ep),
      m = se.event(id, ctx),
      r = se.event(id + '.' + (ep === 4 ? route : ch), ctx);
    const expected = msxSuc.SUC.storyStep(msxSuc.SUC.restore(s0.s), ep === 4 || ep === 'special' ? 'a' : ch).state;
    assert(m.lines.length > 0, 'empty script');
    const after = [...r.lines, ...r.after, ...m.after];
    for (const [list, before] of [[m.lines, true], [after, false]]) for (let i = 0; i < list.length; i++) {
      const l = list[i],
        last = i === list.length - 1;
      body(l);
      lines.push(l.id);
      const b = q('[data-msx-line]'),
        rect = b.getBoundingClientRect();
      if (b.scrollWidth > b.clientWidth + 2 || b.scrollHeight > b.clientHeight + 2 || rect.bottom > innerHeight + 1) notes.push('clip ' + l.id);
      const expectedChoices = before && last ? m.choices : [];
      assert(expectedChoices.length === opts().length && opts().every((e, k) => tidy(e.innerText).includes(tidy(expectedChoices[k].t))), 'options ' + l.id);
      if (before && i === 0) {
        click(q('[data-msx-art]'));
        assert(!q('[data-msx-line]') && q('.mr-aid'), 'art');
        click(q('[data-msx-art]'));
        body(l);
        artCount++;
      }
      if (before && i === 1 || !before && i === 0) {
        prev();
        body(i === 0 ? m.lines.at(-1) : list[i - 1]);
        if (!before) assert(!opts().length, 'double-choice');
        next();
        body(l);
        back++;
      }
      if (expectedChoices.length) {
        if (ep === 3) assert(q('[data-msx-story-choice]'), 'branch warning');
        const button = opts()[expectedChoices.findIndex(c => c.c === ch)];
        const bb = button.getBoundingClientRect();
        if (!button.contains(document.elementFromPoint(bb.x + bb.width / 2, bb.y + bb.height / 2))) notes.push('opt needs scroll ' + l.id);
        const rock = aid === 'kiki' && ep === 1;
        if (rock) assert(window.rockHits === 0, 'impact before choice');
        click(button);
        if (rock) assert(window.rockHits === 1, 'impact at choice');
      } else if (!last || before) next();
    }
    if (aid === 'kiki' && ep === 1) assert(window.rockHits === 1, 'impact repeated');
    await msxSaveWait();
    const save = JSON.parse(localStorage.getItem('mh_monsuc_run_v1'));
    for (const k of ['turn', 'stats', 'storyEnd', 'astory', 'ax3', 'aidBond', 'hp', 'stress']) assert(JSON.stringify(save.s[k]) === JSON.stringify(expected[k]), 'save ' + k + ' got ' + JSON.stringify(save.s[k]) + ' wanted ' + JSON.stringify(expected[k]));
    if (after.length) next();
    await until(() => !q('[data-msx-reader]'));
    await msxSaveWait();
    const final = JSON.parse(localStorage.getItem('mh_monsuc_run_v1'));
    assert(final.s.turn === s0.s.turn, 'turn moved');
    assert(final.phase === 'main', 'resume ' + final.phase);
    return {
      aid,
      ep,
      ch,
      turn: f.turn,
      retry: retry && aid === "atsu" && ep === 1 && ch === "a",
      back,
      artCount,
      lines,
      notes,
      ok: true,
      end: final.s.storyEnd,
      phase: final.phase
    };
  } catch (e) {
    return {
      aid,
      ep,
      ch,
      ok: false,
      lines,
      notes,
      error: e.message,
      body: q('.msx')?.innerText.slice(-160)
    };
  }
}

// 画面ごとに新しい保存領域で開始。検査結果は標準出力のみ。
async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--disable-dev-shm-usage']
  });
  let app;
  try {
    app = await serve();
    const origin = 'http://127.0.0.1:' + app.address().port;
    for (const w of [390, 320, 844]) {
      const p = await openStory(browser, origin, w);
      await p.evaluate(() => {
        const play = SuccessSound.sfx;
        SuccessSound.sfx = function(key, ...args) {
          if (key === 'hit') window.rockHits++;
          return play.call(this, key, ...args);
        };
      });
      const retry = w !== 320;
      if (retry) await p.route(new URL('/monster-hero/data/monhero-success-script-atsu.js', p.url()).href, async r => {
        await new Promise(ok => setTimeout(ok, 280));
        await r.abort();
      }, {
        times: 1
      });
      const rows = [];
      for (const aid of ['mua', 'atsu', 'kiki']) for (const ep of [1, 2, 3, 4, 'special']) for (const ch of ep === 'special' ? ['a'] : ['a', 'b']) {
        await p.evaluate(() => { window.rockHits = 0; });
        const r = await p.evaluate(runCase, {
          aid,
          ep,
          ch,
          retry,
          route: ep === 4 && ch === 'b' ? 'bitter' : 'good'
        });
        rows.push(r);
        if (!r.ok || r.notes.length) {
          console.error(w, aid, ep, ch, r.error || '', r.notes, r.body || '');
          process.exitCode = 1;
        }
      }
      const lines = rows.flatMap(r => r.lines);
      const pass = rows.filter(r => r.ok && !r.notes.length).length;
      console.log(w, {
        pass,
        total: rows.length,
        lines: lines.length,
        unique: new Set(lines).size,
        art: rows.reduce((a, r) => a + (r.artCount || 0), 0),
        prev: rows.reduce((a, r) => a + (r.back || 0), 0),
        retry: rows.filter(r => r.retry).length,
        errors: p.faults,
        missing: [...p.missing]
      });
      if (p.faults.length || p.missing.size) process.exitCode = 1;
      await p.close();
    }
  } finally {
    await browser.close();
    if (app) {
      app.close();
      app.closeAllConnections();
    }
  }
}
main().catch(e => {
  console.error(e);
  process.exitCode = 1;
});

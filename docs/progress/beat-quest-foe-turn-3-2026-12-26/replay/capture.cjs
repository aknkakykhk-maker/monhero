#!/usr/bin/env node
// ペザンテの試作専用。例は node capture.cjs --out film --tech 竜巻アタック,掌打
// --tech を省くと7技。各技とも防げなかった時、みごとに防いだ時の順に撮影する。
// --cuts を指定すると「砂塵嵐」「山崩し」の正面への切り替えと当たりの前後だけを撮る。
// --count を指定した場合は31時点での描画量だけを info.json に記録する。
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const ROOT = path.resolve(__dirname, '../../../..');
const GAME = fs.realpathSync(path.join(ROOT, 'monster-hero'));
const ORIGIN = 'http://localhost';
const MOVES = ['でこぴん', '大ビンタ', 'ハエたたき', '竜巻アタック', 'ぐるぐるアタック', '掌打', '大でこぴん'];

require(path.join(ROOT, 'tools/ci/no-production.js'));
const { chromium } = require(require.resolve('playwright', { paths: [path.join(ROOT, 'tools')] }));

function options() {
  const { values: { out, size, tech, count, cuts } } = parseArgs({ options: {
    out: { type: 'string' }, size: { type: 'string', default: '844x390' },
    tech: { type: 'string' }, cuts: { type: 'boolean', default: false }, count: { type: 'boolean', default: false }
  } });
  if (!out) throw Error('--out に出力名の先頭部分を指定してください');
  if (!['844x390', '390x844', '320x693'].includes(size)) throw Error('未対応の --size ' + size);
  if (cuts && count) throw Error('--cuts と --count は別々に使ってください');
  const allowed = cuts ? ['竜巻アタック', '掌打'] : MOVES;
  const moves = tech === undefined ? allowed : tech.split(',').map(s => s.trim().normalize('NFC'));
  if (new Set(moves).size !== moves.length || moves.some(n => !allowed.includes(n)))
    throw Error('--tech は次の元の技名から重複なしで指定してください。' + allowed.join(','));
  const [width, height] = size.split('x').map(Number);
  const targets = moves.flatMap(name => ['bad', 'good'].map(judge => ({
    name, judge, width, height, dir: path.join(path.resolve(out) + '-' + judge + '-' + size, '10-' + name)
  })));
  for (const { dir } of targets) {
    if (fs.existsSync(dir)) throw Error('撮影先がすでにあります。別の --out を指定してください。' + dir);
  }
  return { targets, cuts, count, viewport: { width, height } };
}

// サーバーは立ち上げず、仮の localhost の静的ファイルだけを手元から返す。
// 実際のネットワークへ続ける処理はなく、保存領域もこのページだけの仮のものにする。
async function isolate(context) {
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== ORIGIN || request.method() !== 'GET' || !url.pathname.startsWith('/monster-hero/'))
      return route.abort();
    let file;
    try {
      file = await fs.promises.realpath(path.join(ROOT, decodeURIComponent(url.pathname)));
      if (!file.startsWith(GAME + path.sep) || !(await fs.promises.stat(file)).isFile()) return route.abort();
    } catch {
      return route.fulfill({ status: 404, body: '' });
    }
    return route.fulfill({ path: file });
  });
  await context.routeWebSocket('**/*', socket => socket.close());
  await context.addInitScript(() => {
    for (const key of ['localStorage', 'sessionStorage']) {
      const data = new Map();
      Object.defineProperty(window, key, { value: {
        get length() { return data.size; },
        key: i => Array.from(data.keys())[i] ?? null,
        getItem: k => data.get(String(k)) ?? null,
        setItem: (k, v) => { data.set(String(k), String(v)); },
        removeItem: k => { data.delete(String(k)); },
        clear: () => data.clear()
      } });
    }
    window.__mhBeatQuestFull = window.__mhBeatQuestAllChapters = window.__mhBattleFxBoostPreview = true;
  });
}

async function setup(page, count) {
  await page.goto(ORIGIN + '/monster-hero/index.html', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => typeof BEAT_QUEST_BOUT === 'object' && typeof BeatQuestScene === 'function'
    && typeof msxFxEngine === 'function' && typeof BEAT_QUEST_WIELD === 'object', null, { timeout: 120000 });
  await page.evaluate(count => {
    const el = document.createElement('div');
    el.id = 'sample';
    el.className = 'mhbq bqv-camp';
    for (const attr of ['data-mh-screen', 'data-beat-quest', 'data-beat-quest-battle', 'data-bq-fx', 'data-bq-scene-wait'])
      el.setAttribute(attr, '1');
    const css = document.createElement('style');
    css.textContent = BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_VIEW_CSS + BEAT_QUEST_TOTAL_CSS
      + BEAT_QUEST_CAMP_CSS + BEAT_QUEST_POLISH_CSS + BEAT_QUEST_FOE_STAGE_CSS + BQF_CSS + BQQ_CSS
      + BQQ_BATTLE_CSS + BQ_FIT_CSS
      + ' body > :not(#sample){display:none!important} #sample{position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483647}';
    document.head.append(css);
    document.body.append(el);
    const root = ReactDOM.createRoot(el);
    window.showScene = node => ReactDOM.flushSync(() => root.render(node));
    const start = BEAT_QUEST_FX_STAGE.start;
    BEAT_QUEST_FX_STAGE.start = o => (window.shotStage = start(o));
    BEAT_QUEST_FX_LEN.pick = () => 'full';
    Audio_.fgPlaySeFile = () => Promise.resolve({ stop() {} });
    if (count) {
      const gl = WebGLRenderingContext.prototype;
      const draw = gl.drawArrays;
      gl.drawArrays = function(mode, first, vertices) {
        if (window.shotOps) window.shotOps.push(vertices);
        return draw.call(this, mode, first, vertices);
      };
    }
  }, count);
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.clock.install();
}

// ブラウザ内で実行。物語10話のボスと検査用の隊から実際のターンの結果を得る。
async function prepare({ name, judge, width, height }) {
  const party = { members: ['Mocchi', 'Tiger', 'Suezo'].map(sp => ({ sp, exp: 900 })) };
  const foes = beatQuestRunPlan({ party, boss: beatQuestStoryBossOf(10), seed: 11 });
  const boss = foes.at(-1);
  const list = beatQuestStoryFoeOriginals(boss.id, boss.sp, 'boss')
    || BEAT_QUEST_FOE_LOOK_TECHS[BEAT_QUEST_LOOK_TECH_OF[boss.look] || boss.look] || beatQuestTechsOf(boss.sp);
  const move = list.find(m => m.name === name);
  if (!move) throw Error('元の技がありません。' + name);
  const id = move.chartId || move.id;
  // 大でこぴんだけは現行の第1章の6技の外で指定する。
  const b = beatQuestTurnStart({ party, boss, tier: 2, equip: null, progression: true,
    ...(name === '大でこぴん' ? {} : { ch: 1 }) });
  b.run = { step: foes.length - 1, foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 11, story: 10, ch: 1 };
  b.foe = { ...b.foe, techs: [id],
    ...(b.foe.set?.rows[id] ? { set: { ...b.foe.set, n: [id], best: [] } } : {}) };
  b.queue = [...b.queue].sort((p, q) => (q.who === 'foe') - (p.who === 'foe') || (p.i || 0) - (q.i || 0));
  const result = { judgments: judge === 'good' ? { MARVELOUS: 40 } : { GREAT: 8, MISS: 32 },
    fullCombo: false, cleared: true, precise: 12 };
  const perf = beatQuestGearPerf(beatQuestPerfOf(result, null), null, undefined, null);
  const turn = window.shotTurn = beatQuestTurnApply(b, perf, null, null);
  const last = turn.log.at(-1);
  window.shotStage = null;
  BEAT_QUEST_BOUT.open(turn, width, height);
  for (let i = 0; BEAT_QUEST_BOUT.state(turn) === 'wait' && i < 1200; i++)
    await new Promise(resolve => setTimeout(resolve, 25));
  const lack = BEAT_QUEST_BOUT.lack;
  if (BEAT_QUEST_BOUT.state(turn) !== 'ready' || lack.length) throw Error('舞台の準備失敗 ' + JSON.stringify(lack));
  return { tech: last.tech, mv: last.mv || last.tech, guard: beatQuestFoeGuardLv(last), lack };
}

async function shoot(page, cdp, target, { warmup, count, cuts }) {
  const { name, judge, dir } = target;
  const meta = await page.evaluate(prepare, target);
  if (meta.mv !== name || meta.guard !== (judge === 'good' ? 2 : 0)) throw Error('技か守りが違います。' + JSON.stringify(meta));
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 5000)));
  const stage = await page.evaluate(count => {
    if (count) window.shotOps = [];
    window.showScene(React.createElement(BeatQuestScene, { b: window.shotTurn, onDone() {} }));
    const run = window.shotStage;
    if (!document.querySelector('#sample .bqbout') || !run || !(run.end > run.hit && run.hit > 0))
      throw Error('舞台が開始できません');
    window.shotAnimations = document.querySelector('#sample').getAnimations({ subtree: true });
    return { hit: run.hit, end: run.end, se: run.se.list, bout: true };
  }, count);
  const times = warmup ? [1000, 1800]
    : cuts ? [name === '竜巻アタック' ? -680 : -640, -120, -60, -56, 110, 520].map(dt => stage.hit + dt)
    : count ? Array.from({ length: 31 }, (_, i) => Math.round((stage.end - 5) * i / 30))
    : Array.from({ length: Math.floor(stage.end * 30 / 1000) }, (_, i) => Math.round(i * 1000 / 30));
  if (!warmup) fs.mkdirSync(dir, { recursive: true });
  let last = 0;
  for (const [i, t] of times.entries()) {
    if (t > last) await page.clock.fastForward(t - last);
    last = t;
    await page.evaluate(ms => {
      for (const anim of window.shotAnimations) {
        anim.pause();
        anim.currentTime = ms * anim.playbackRate;
      }
    }, t);
    if (count) continue;
    const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94 });
    if (!warmup) fs.writeFileSync(path.join(dir, String(i).padStart(5, '0') + '.jpg'), shot.data, { encoding: 'base64', flag: 'wx' });
  }
  if (count) {
    const ops = await page.evaluate(() => {
      const list = window.shotOps;
      window.shotOps = null;
      return list;
    });
    if (!ops.length) throw Error('WebGL の描画を計測できません。' + name);
    stage.drawArrays = ops.length;
    stage.triangles = ops.reduce((sum, vertices) => sum + vertices, 0) / 3;
    stage.maxTriangles = Math.max(...ops) / 3;
    console.log('cost', name, judge, stage.drawArrays, stage.triangles, stage.maxTriangles);
  }
  await page.clock.resume();
  await page.evaluate(() => { window.showScene(null); BEAT_QUEST_BOUT.free(); });
  if (!warmup) {
    const info = { ...stage, ...meta, frames: times.length, times };
    fs.writeFileSync(path.join(dir, 'info.json'), JSON.stringify(info), { flag: 'wx' });
    console.log(name, judge, meta.tech, meta.guard, stage.hit, stage.end, times.length);
  }
}

async function main() {
  const { targets, viewport, cuts, count } = options();
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--disable-background-networking', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  });
  try {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    await isolate(context);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await setup(page, count);
    // 初回の白いコマを避ける。練習の2枚はファイルにも本数にも含めない。
    if (!count) await shoot(page, cdp, { name: 'でこぴん', judge: 'bad', ...viewport }, { warmup: true, count });
    for (const target of targets) {
      await shoot(page, cdp, target, { count, cuts });
      if (errors.length) throw Error(errors.join('\n'));
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
